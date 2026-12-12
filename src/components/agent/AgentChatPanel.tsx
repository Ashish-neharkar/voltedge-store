'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  X,
  Send,
  Sparkles,
  RotateCcw,
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  PackagePlus,
  ExternalLink,
  Layers,
  Star,
  Search,
} from 'lucide-react';
import { useChat, type Suggestion, type ChatMessage } from '@/context/ChatContext';
import { useCart } from '@/context/CartContext';
import { ProductHit } from '@/lib/algolia';

export interface AgentChatPanelProps {
  isOpen?: boolean;
  onClose?: () => void;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&#8250;/g, '›')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function renderRichText(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-bold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

/** Tappable quick replies: short label shown, full prompt sent */
function QuickReplies({
  items,
  onPick,
  disabled,
  heading,
}: {
  items: Suggestion[];
  onPick: (prompt: string) => void;
  disabled: boolean;
  heading?: string;
}) {
  if (!items.length) return null;
  return (
    <div className="mt-2.5 w-full">
      {heading && (
        <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {heading}
        </span>
      )}
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {items.map((s) => (
          <button
            key={s.label + s.prompt}
            type="button"
            disabled={disabled}
            onClick={() => onPick(s.prompt)}
            className="cursor-pointer rounded-full border border-[#4F46E5]/35 bg-white px-3 py-1.5 text-left text-xs font-semibold text-[#4F46E5] shadow-2xs transition hover:bg-[#4F46E5] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function AgentProductSlider({
  title,
  items,
  isAccessory = false,
  topPickId = '',
}: {
  title: string;
  items: ProductHit[];
  isAccessory?: boolean;
  topPickId?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const cartContext = useCart() as unknown as {
    items?: Array<{
      product?: ProductHit;
      objectID?: string;
      quantity?: number;
    }>;
    addToCart: (product: ProductHit, quantity?: number) => void;
    updateQuantity?: (objectID: string, quantity: number) => void;
    removeFromCart?: (objectID: string) => void;
  };

  if (!items || items.length === 0) return null;

  const getQty = (id: string): number => {
    if (!Array.isArray(cartContext.items)) return 0;
    const found = cartContext.items.find(
      (i) => i.objectID === id || i.product?.objectID === id
    );
    return found?.quantity || 0;
  };

  const handleIncrease = (product: ProductHit, currentQty: number) => {
    if (currentQty === 0) {
      cartContext.addToCart(product, 1);
    } else if (typeof cartContext.updateQuantity === 'function') {
      cartContext.updateQuantity(product.objectID, currentQty + 1);
    } else {
      cartContext.addToCart(product, 1);
    }
  };

  const handleDecrease = (objectID: string, currentQty: number) => {
    if (currentQty <= 1) {
      if (typeof cartContext.removeFromCart === 'function') {
        cartContext.removeFromCart(objectID);
      } else if (typeof cartContext.updateQuantity === 'function') {
        cartContext.updateQuantity(objectID, 0);
      }
    } else if (typeof cartContext.updateQuantity === 'function') {
      cartContext.updateQuantity(objectID, currentQty - 1);
    }
  };

  const scrollSlider = (direction: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: direction * 204, behavior: 'smooth' });
  };

  const ordered = [...items].sort((a, b) =>
    a.objectID === topPickId ? -1 : b.objectID === topPickId ? 1 : 0
  );

  return (
    <div className="mt-3 w-full">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {isAccessory ? (
            <PackagePlus className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" aria-hidden="true" />
          ) : (
            <Layers className="h-3.5 w-3.5 shrink-0 text-[#4F46E5]" aria-hidden="true" />
          )}
          <span className="truncate text-[11px] font-extrabold uppercase tracking-wider text-[#111827]">
            {title}
          </span>
          <span className="shrink-0 rounded-full bg-[#EEF0F8] px-1.5 py-0.5 text-[10px] font-bold text-[#4F46E5]">
            {items.length}
          </span>
        </div>

        {items.length > 1 && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => scrollSlider(-1)}
              aria-label={`Scroll ${title} left`}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1 text-[#111827] transition hover:border-[#4F46E5] hover:text-[#4F46E5]"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollSlider(1)}
              aria-label={`Scroll ${title} right`}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white p-1 text-[#111827] transition hover:border-[#4F46E5] hover:text-[#4F46E5]"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div ref={scrollRef} className="flex gap-2.5 overflow-x-auto scroll-smooth pb-2">
        {ordered.map((item) => {
          const qty = getQty(item.objectID);
          const cleanName = decodeHtml(item.name);
          const cleanDesc = item.description ? decodeHtml(item.description) : '';
          const productHref = `/product/${encodeURIComponent(item.objectID)}`;
          const isTopPick = !isAccessory && item.objectID === topPickId;
          const showRating = typeof item.rating === 'number' && item.rating >= 1 && item.rating <= 6;

          return (
            <article
              key={item.objectID}
              className={`group flex w-44 sm:w-48 shrink-0 flex-col justify-between rounded-2xl border bg-white p-2.5 sm:p-3 shadow-2xs transition hover:shadow-md ${
                isTopPick
                  ? 'border-[#4F46E5] ring-2 ring-[#4F46E5]/20'
                  : 'border-slate-200/90 hover:border-[#4F46E5]/50'
              }`}
            >
              <div>
                <div className="relative flex h-24 sm:h-28 w-full items-center justify-center rounded-xl bg-[#F5F6FA] p-2">
                  {isTopPick && (
                    <span className="absolute right-1.5 top-1.5 z-10 rounded bg-[#4F46E5] px-1.5 py-0.5 text-[9px] font-bold text-white">
                      Top Pick
                    </span>
                  )}
                  {item.free_shipping && (
                    <span className="absolute left-1.5 top-1.5 z-10 rounded bg-emerald-700 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      Free Ship
                    </span>
                  )}
                  <Link
                    href={productHref}
                    className="flex h-full w-full cursor-pointer items-center justify-center"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={cleanName}
                        className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="text-[10px] text-slate-400">No Image</span>
                    )}
                  </Link>
                </div>

                <div className="mt-2 flex items-center justify-between gap-1">
                  <span className="truncate text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                    {item.brand || 'VoltEdge'}
                  </span>
                  <Link
                    href={productHref}
                    aria-label={`Open ${cleanName}`}
                    className="shrink-0 cursor-pointer text-slate-400 hover:text-[#4F46E5]"
                  >
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                <h4 className="mt-0.5">
                  <Link
                    href={productHref}
                    className="line-clamp-2 cursor-pointer text-xs font-bold text-[#111827] !no-underline hover:text-[#4F46E5]"
                  >
                    {cleanName}
                  </Link>
                </h4>

                {showRating && (
                  <div className="mt-1 flex items-center gap-0.5 text-[11px] font-semibold text-amber-600">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    {item.rating!.toFixed(1)}
                  </div>
                )}

                {cleanDesc && (
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#4B5563]">
                    {cleanDesc}
                  </p>
                )}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-slate-100 pt-2">
                <span className="text-xs font-extrabold text-[#111827]">
                  ${Number(item.price || 0).toFixed(2)}
                </span>

                {qty > 0 ? (
                  <div
                    role="group"
                    aria-label={`Quantity in cart for ${cleanName}`}
                    className="inline-flex shrink-0 items-center rounded-lg border border-[#4F46E5] bg-[#EEF0F8]"
                  >
                    <button
                      type="button"
                      onClick={() => handleDecrease(item.objectID, qty)}
                      aria-label={`Decrease quantity of ${cleanName}`}
                      className="cursor-pointer rounded-l-md px-1.5 py-0.5 text-xs font-bold text-[#4F46E5] transition hover:bg-[#4F46E5] hover:text-white"
                    >
                      −
                    </button>
                    <span className="min-w-4 text-center text-[11px] font-extrabold text-[#111827]">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleIncrease(item, qty)}
                      aria-label={`Increase quantity of ${cleanName}`}
                      className="cursor-pointer rounded-r-md px-1.5 py-0.5 text-xs font-bold text-[#4F46E5] transition hover:bg-[#4F46E5] hover:text-white"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleIncrease(item, 0)}
                    aria-label={`Add ${cleanName} to cart`}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#4F46E5] px-2 py-1 text-[11px] font-bold text-white transition hover:bg-[#4338CA]"
                  >
                    <ShoppingCart className="h-3 w-3" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function getContextPills(messages: ChatMessage[]): string[] {
  const lastWithMemory = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant' && m.memory);
  if (!lastWithMemory?.memory) return [];
  const mem = lastWithMemory.memory;
  return [mem.category, mem.budget, mem.brand, mem.need, ...(mem.mustHaves || [])]
    .filter((v, i, arr) => !!v && arr.indexOf(v) === i)
    .slice(0, 5);
}

export default function AgentChatPanel({
  isOpen,
  onClose,
  externalPrompt,
  onClearExternalPrompt,
}: AgentChatPanelProps) {
  const {
    isChatOpen,
    closeChat,
    messages,
    isThinking,
    sendMessage,
    clearConversation,
    clearExternalPrompt,
  } = useChat();

  const resolvedOpen = typeof isOpen === 'boolean' ? isOpen : isChatOpen;
  const handleClose = onClose || closeChat;
  const handleClearPrompt = onClearExternalPrompt || clearExternalPrompt;

  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastDispatchedPromptRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      resolvedOpen &&
      externalPrompt &&
      externalPrompt.trim() &&
      lastDispatchedPromptRef.current !== externalPrompt
    ) {
      lastDispatchedPromptRef.current = externalPrompt;
      const promptText = externalPrompt;
      handleClearPrompt();
      void sendMessage(promptText);
    }
    if (!externalPrompt) {
      lastDispatchedPromptRef.current = null;
    }
  }, [resolvedOpen, externalPrompt, handleClearPrompt, sendMessage]);

  useEffect(() => {
    if (resolvedOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isThinking, resolvedOpen]);

  const contextPills = getContextPills(messages);

  if (!resolvedOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking) return;
    const text = input;
    setInput('');
    void sendMessage(text);
  };

  return (
    <aside
      aria-label="VoltEdge AI Shopping Advisor"
      className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full flex-col border-l border-slate-200 bg-white shadow-2xl sm:w-[400px] lg:w-[30%]"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200/80 bg-gradient-to-r from-[#4F46E5] to-[#4338CA] px-4 py-3.5 sm:px-5 sm:py-4 text-white">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
            <Sparkles className="h-4 w-4 text-white" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-extrabold tracking-tight">
              Volt · VoltEdge Advisor
            </h2>
            <p className="truncate text-[11px] text-indigo-100">
              Your personal tech shopping expert
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={clearConversation}
            title="New conversation"
            aria-label="Start new conversation"
            className="cursor-pointer rounded-lg p-2 text-indigo-100 transition hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close AI Advisor"
            className="cursor-pointer rounded-lg p-2 text-indigo-100 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* What the agent understood so far */}
      {contextPills.length > 0 && (
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-white px-4 py-2 sm:px-5">
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Search className="h-3 w-3" aria-hidden="true" />
            Looking for
          </span>
          {contextPills.map((pill) => (
            <span
              key={pill}
              className="shrink-0 rounded-full bg-[#EEF0F8] px-2.5 py-1 text-[11px] font-semibold capitalize text-[#4F46E5]"
            >
              {pill}
            </span>
          ))}
        </div>
      )}

      {/* Conversation */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#F5F6FA]/75 p-4 sm:p-5">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isLatestAssistant = !isUser && idx === messages.length - 1 && !isThinking;

          const hasProducts = !isUser && Array.isArray(msg.products) && msg.products.length > 0;
          const hasAccessories =
            !isUser && Array.isArray(msg.accessories) && msg.accessories.length > 0;
          const suggestions = isLatestAssistant ? msg.suggestions || [] : [];

          return (
            <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[92%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs leading-relaxed shadow-2xs sm:text-sm ${
                  isUser
                    ? 'rounded-br-sm bg-[#4F46E5] text-white'
                    : 'rounded-bl-sm border border-slate-200/90 bg-white text-[#111827]'
                }`}
              >
                {isUser ? msg.content : renderRichText(msg.content)}
              </div>

              {hasProducts && (
                <AgentProductSlider
                  title="Top Matches"
                  items={msg.products!}
                  topPickId={msg.topPickId || ''}
                />
              )}

              {hasAccessories && (
                <AgentProductSlider
                  title={msg.accessoryLabel || 'Compatible Accessories'}
                  items={msg.accessories!}
                  isAccessory
                />
              )}

              <QuickReplies
                items={suggestions}
                disabled={isThinking}
                onPick={(prompt) => void sendMessage(prompt)}
                heading={hasProducts || hasAccessories ? 'Next step' : undefined}
              />
            </div>
          );
        })}

        {isThinking && (
          <div className="flex w-fit items-center gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-xs text-[#4B5563] shadow-2xs">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#4F46E5]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#4F46E5] [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#4F46E5] [animation-delay:300ms]" />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="shrink-0 border-t border-slate-200 bg-white p-3 sm:p-3.5">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F5F6FA] p-1.5 focus-within:border-[#4F46E5] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#4F46E5]/15">
          <label htmlFor="agent-advisor-input" className="sr-only">
            Ask VoltEdge AI Advisor
          </label>
          <input
            id="agent-advisor-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tell me what you need, e.g. 'a laptop for college under $800'"
            className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs text-[#111827] placeholder-slate-400 focus:outline-none sm:text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            aria-label="Send message"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#4F46E5] text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </form>
    </aside>
  );
}