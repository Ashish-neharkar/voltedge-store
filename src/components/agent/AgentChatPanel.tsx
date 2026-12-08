'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { InstantSearch, usePromptSuggestions } from 'react-instantsearch';
import { useChat as useAIChat } from '@ai-sdk/react';
import { DefaultChatTransport, UIMessage } from 'ai';
import {
  Sparkles,
  X,
  Send,
  Trash2,
  ShoppingCart,
  Star,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Check,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import {
  searchClient,
  ALGOLIA_APP_ID,
  ALGOLIA_API_KEY,
  ALGOLIA_AGENT_ID,
  ALGOLIA_INDEX_NAME,
  getAgentCompletionsUrl,
  ProductHit,
} from '@/lib/algolia';
import { useCart } from '@/context/CartContext';

interface AgentChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  externalPrompt: string | null;
  onClearExternalPrompt: () => void;
}

interface ProductSliderGroup {
  id: string;
  title: string;
  category?: string;
  products: ProductHit[];
}

function extractProductGroupsFromMessage(
  message: UIMessage
): ProductSliderGroup[] {
  const groups: ProductSliderGroup[] = [];
  const globalSeenIds = new Set<string>();

  if (!Array.isArray(message.parts)) return groups;

  message.parts.forEach((part, idx) => {
    const anyPart = part as Record<string, unknown>;
    const partType = String(anyPart.type || '');

    if (
      partType.startsWith('tool-') &&
      anyPart.state === 'output-available' &&
      anyPart.output
    ) {
      const output = anyPart.output as Record<string, unknown>;
      const input = (anyPart.input || {}) as Record<string, unknown>;
      const hits = Array.isArray(output.hits)
        ? output.hits
        : Array.isArray(output)
          ? output
          : [];

      const groupProducts: ProductHit[] = [];

      for (const raw of hits) {
        const hit = raw as Partial<ProductHit>;
        if (hit && hit.objectID && hit.name && !globalSeenIds.has(hit.objectID)) {
          globalSeenIds.add(hit.objectID);
          groupProducts.push({
            objectID: String(hit.objectID),
            name: String(hit.name),
            description: String(hit.description || ''),
            brand: String(hit.brand || 'Electronics'),
            categories: Array.isArray(hit.categories) ? hit.categories : [],
            type: String(hit.type || ''),
            price: Number(hit.price || 0),
            price_range: hit.price_range ? String(hit.price_range) : undefined,
            image: String(hit.image || ''),
            free_shipping: Boolean(hit.free_shipping),
            rating: typeof hit.rating === 'number' ? hit.rating : undefined,
          });
        }
      }

      if (groupProducts.length > 0) {
        const rawQuery =
          typeof input.query === 'string' && input.query.trim()
            ? input.query.trim()
            : '';
        const inferredCategory =
          groupProducts[0]?.type || groupProducts[0]?.categories?.[0] || '';

        const sliderTitle = rawQuery
          ? rawQuery.charAt(0).toUpperCase() + rawQuery.slice(1)
          : idx === 0
            ? 'Recommended Products'
            : 'Compatible Accessories & Add-ons';

        groups.push({
          id: `${message.id}-group-${idx}`,
          title: sliderTitle,
          category: inferredCategory,
          products: groupProducts,
        });
      }
    }
  });

  return groups;
}

function extractTextFromMessage(message: UIMessage): string {
  if (!Array.isArray(message.parts)) return '';
  return message.parts
    .filter((p) => p.type === 'text')
    .map((p) => (p as { type: 'text'; text: string }).text)
    .join('');
}

function formatUserBubbleText(raw: string): string {
  const markerIndex = raw.indexOf('\n\nSHOPPING_UI_CONTEXT:');
  if (markerIndex !== -1) {
    return raw.slice(0, markerIndex);
  }
  return raw;
}

function FormattedAgentText({ text, isUser }: { text: string; isUser: boolean }) {
  const displayText = isUser ? formatUserBubbleText(text) : text;
  const lines = displayText.split('\n');

  const renderInlineBold = (line: string) => {
    const segments = line.split(/(\*\*[^*]+\*\*)/g);
    return segments.map((seg, i) => {
      if (seg.startsWith('**') && seg.endsWith('**')) {
        return (
          <strong
            key={i}
            className={isUser ? 'font-bold text-white' : 'font-bold text-[#1C326B]'}
          >
            {seg.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={i}>{seg}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span
                className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
                  isUser ? 'bg-[#FFB63F]' : 'bg-[#1C326B]'
                }`}
              />
              <span
                className={`text-[15px] leading-relaxed ${
                  isUser ? 'text-white' : 'text-[#4d4d4d]'
                }`}
              >
                {renderInlineBold(trimmed.slice(2))}
              </span>
            </div>
          );
        }

        return (
          <p
            key={idx}
            className={`!text-[15px] leading-relaxed ${
              isUser ? '!text-white' : '!text-[#4d4d4d]'
            }`}
          >
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}

function ProductGroupSlider({
  group,
  onSeeMoreLikeThis,
}: {
  group: ProductSliderGroup;
  onSeeMoreLikeThis: (group: ProductSliderGroup) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { addToCart } = useCart();
  const [addedId, setAddedId] = useState<string | null>(null);

  const scrollByAmount = (offset: number) => {
    scrollRef.current?.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleQuickAdd = (product: ProductHit) => {
    addToCart(product, 1);
    setAddedId(product.objectID);
    setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <div className="mt-3.5 border-t border-slate-200/80 pt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
            {group.title}
          </h4>
          <span className="text-[11px] text-[#4d4d4d]">
            {group.products.length}{' '}
            {group.products.length === 1 ? 'result' : 'results'}
          </span>
        </div>

        {group.products.length > 2 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollByAmount(-210)}
              aria-label="Scroll products left"
              className="rounded-full border border-slate-200 bg-white p-1 text-[#1C326B] hover:bg-slate-100"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(210)}
              aria-label="Scroll products right"
              className="rounded-full border border-slate-200 bg-white p-1 text-[#1C326B] hover:bg-slate-100"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory"
      >
        {group.products.map((prod) => {
          const isAdded = addedId === prod.objectID;
          return (
            <div
              key={prod.objectID}
              className="w-[182px] shrink-0 snap-start flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-sm hover:border-[#1C326B] transition"
            >
              <div>
                <span className="block truncate rounded bg-[#1C326B] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  {prod.brand || prod.type || 'Featured'}
                </span>

                <Link
                  href={`/product/${encodeURIComponent(prod.objectID)}`}
                  className="my-2 flex h-24 items-center justify-center rounded-lg bg-white p-1 !no-underline"
                >
                  {prod.image ? (
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">No image</span>
                  )}
                </Link>

                <Link
                  href={`/product/${encodeURIComponent(prod.objectID)}`}
                  className="line-clamp-2 !text-[14px] font-bold leading-snug !text-[#1C326B] hover:underline"
                >
                  {prod.name}
                </Link>

                {typeof prod.rating === 'number' && prod.rating > 0 && (
                  <div className="mt-1 flex items-center gap-1 text-xs text-[#4d4d4d]">
                    <Star className="h-3 w-3 fill-[#FFB63F] text-[#FFB63F]" />
                    <span className="font-semibold">{prod.rating.toFixed(1)}</span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                <span className="text-sm font-extrabold text-[#1C326B]">
                  ${prod.price.toFixed(2)}
                </span>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(prod)}
                  aria-label={`Add ${prod.name} to cart`}
                  className="inline-flex items-center gap-1 rounded-md bg-[#FFB63F] px-2 py-1 text-xs font-bold text-[#1C326B] hover:brightness-95 transition"
                >
                  {isAdded ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>Added</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-3 w-3" />
                      <span>Add</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onSeeMoreLikeThis(group)}
        className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#1C326B] hover:underline"
      >
        <span>See more like this</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/**
 * Stable Algolia Prompt Suggestions block inside the Chat Panel.
 * Uses a static memoized context object to prevent re-render loops.
 */
function ChatPanelSuggestions({
  contextData,
  onSelect,
  disabled,
}: {
  contextData: Record<string, unknown>;
  onSelect: (prompt: string) => void;
  disabled: boolean;
}) {
  const { suggestions, isLoading } = usePromptSuggestions({
    agentId: ALGOLIA_AGENT_ID,
    context: contextData,
  });

  if (isLoading) {
    return (
      <div className="pt-1 space-y-2">
        {[1, 2].map((n) => (
          <div
            key={n}
            className="h-10 w-full animate-pulse rounded-xl border border-slate-200 bg-slate-50"
          />
        ))}
      </div>
    );
  }

  if (suggestions.length === 0) return null;

  return (
    <div className="pt-1 space-y-2">
      <span className="block text-xs font-bold uppercase tracking-wider text-[#1C326B]">
        Suggested Follow-ups:
      </span>
      {suggestions.map((promptText, idx) => (
        <button
          key={`${idx}-${promptText}`}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(promptText)}
          className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-[15px] text-[#4d4d4d] hover:border-[#1C326B] hover:text-[#1C326B] disabled:opacity-50 transition cursor-pointer"
        >
          {promptText}
        </button>
      ))}
    </div>
  );
}

export default function AgentChatPanel({
  isOpen,
  onClose,
  externalPrompt,
  onClearExternalPrompt,
}: AgentChatPanelProps) {
  const [input, setInput] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: getAgentCompletionsUrl(),
        headers: {
          'x-algolia-application-id': ALGOLIA_APP_ID,
          'x-algolia-api-key': ALGOLIA_API_KEY,
        },
        fetch: async (url, init) => {
          console.log('[Algolia Agent Studio] Request ->', {
            url,
            method: init?.method,
            body: init?.body ? JSON.parse(String(init.body)) : null,
          });
          const res = await fetch(url, init);
          console.log('[Algolia Agent Studio] HTTP Response <-', {
            status: res.status,
            statusText: res.statusText,
            ok: res.ok,
          });
          return res;
        },
      }),
    []
  );

  const {
    messages,
    sendMessage,
    setMessages,
    status,
    error,
  } = useAIChat({
    id: 'voltedge-shopping-assistant',
    transport,
    onFinish: ({ message }) => {
      console.log('[Algolia Agent Studio] Stream Finished:', {
        messageId: message.id,
        role: message.role,
        text: extractTextFromMessage(message),
        parts: message.parts,
        extractedProductGroups: extractProductGroupsFromMessage(message),
      });
    },
    onError: (err) => {
      console.error('[Algolia Agent Studio] Stream Error:', err);
    },
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  const handleSend = (textToSend?: string) => {
    const cleanText = (textToSend ?? input).trim();
    if (!cleanText || isLoading) return;

    console.log('[Algolia Agent Studio] Sending User Query:', cleanText);
    sendMessage({ text: cleanText });
    if (!textToSend) setInput('');
  };

  const handleSeeMoreLikeThis = (group: ProductSliderGroup) => {
    if (isLoading) return;

    const allShownIds = messages.flatMap((m) =>
      extractProductGroupsFromMessage(m).flatMap((g) =>
        g.products.map((p) => p.objectID)
      )
    );

    const shoppingUiContext = {
      selectedSliderTitle: group.title,
      selectedCategory: group.category || '',
      visibleProducts: group.products.map((p) => ({
        objectID: p.objectID,
        name: p.name,
        brand: p.brand,
        type: p.type,
        categories: p.categories,
        price_range: p.price_range,
      })),
      previouslyShownObjectIDs: Array.from(new Set(allShownIds)),
    };

    const userVisiblePrompt = `Show me more products like ${group.title}`;
    const fullPayload = `${userVisiblePrompt}\n\nSHOPPING_UI_CONTEXT: ${JSON.stringify(
      shoppingUiContext
    )}`;

    console.log('[Algolia Agent Studio] Sending See More Like This:', shoppingUiContext);
    sendMessage({ text: fullPayload });
  };

  useEffect(() => {
    if (externalPrompt && isOpen) {
      const timer = setTimeout(() => {
        console.log('[Algolia Agent Studio] Sending External Prompt:', externalPrompt);
        sendMessage({ text: externalPrompt });
        onClearExternalPrompt();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [externalPrompt, isOpen, sendMessage, onClearExternalPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  // Memoize suggestion context so InstantSearch only fetches once per completed turn
  const suggestionState = useMemo(() => {
    const lastAssistant = [...messages]
      .reverse()
      .find((m) => m.role === 'assistant');
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const products = lastAssistant
      ? extractProductGroupsFromMessage(lastAssistant).flatMap((g) =>
          g.products.slice(0, 4).map((p) => ({
            objectID: p.objectID,
            name: p.name,
            brand: p.brand,
            type: p.type,
            price: p.price,
          }))
        )
      : [];

    const key = lastAssistant
      ? `${lastAssistant.id}-${products.length}`
      : 'welcome-state';

    const data: Record<string, unknown> =
      messages.length === 0
        ? {
            storefront: 'VoltEdge Electronics',
            departments: ['Laptops', 'Mobiles', 'Audio', 'Gaming', 'Smart Home'],
          }
        : {
            lastUserQuery: lastUser
              ? formatUserBubbleText(extractTextFromMessage(lastUser))
              : '',
            displayedProducts: products,
          };

    return { key, data };
  }, [messages]);

  if (!isOpen) return null;

  const missingAgentConfig = !ALGOLIA_AGENT_ID || !ALGOLIA_API_KEY;

  return (
    <aside
      className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-slate-200 bg-white shadow-2xl transition-all duration-300 ${
        isExpanded ? 'lg:w-[48%]' : 'lg:w-[30%]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-[#1C326B] px-4 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFB63F] text-[#1C326B]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold leading-tight text-white">
              AI Assistant
            </h2>
            <span className="block text-[11px] text-slate-200">
              VoltEdge Shopping Advisor
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            title={isExpanded ? 'Restore 30% width' : 'Expand assistant panel'}
            className="hidden lg:inline-flex rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMessages([])}
            title="Clear conversation"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close assistant"
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {missingAgentConfig && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
          <span>
            Add <code>NEXT_PUBLIC_ALGOLIA_AGENT_ID</code> and{' '}
            <code>NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY</code> in your environment
            variables to connect your live Algolia Agent.
          </span>
        </div>
      )}

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto space-y-4 bg-white p-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-start">
            <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-slate-200 bg-slate-50 px-4 py-3">
              <p className="!text-[15px] !text-[#4d4d4d]">
                Hello! I&apos;m your VoltEdge Shopping Assistant. Are you
                looking for laptops, smartphones, audio gear, gaming setups, or
                smart home devices today?
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const textContent = extractTextFromMessage(msg);
          const productGroups = !isUser
            ? extractProductGroupsFromMessage(msg)
            : [];

          const isSearchingCatalog =
            !isUser &&
            Array.isArray(msg.parts) &&
            msg.parts.some((p) => {
              const ap = p as Record<string, unknown>;
              return (
                String(ap.type || '').startsWith('tool-') &&
                ap.state !== 'output-available'
              );
            });

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${
                isUser ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[94%] rounded-2xl px-4 py-3 ${
                  isUser
                    ? 'bg-[#1C326B] text-white rounded-br-sm'
                    : 'border border-slate-200 bg-slate-50 text-[#4d4d4d] rounded-bl-sm'
                }`}
              >
                {isSearchingCatalog && !textContent && (
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1C326B]">
                    <Sparkles className="h-3.5 w-3.5 animate-spin" />
                    <span>Searching VoltEdge catalog...</span>
                  </div>
                )}

                {textContent && (
                  <FormattedAgentText text={textContent} isUser={isUser} />
                )}

                {productGroups.map((group) => (
                  <ProductGroupSlider
                    key={group.id}
                    group={group}
                    onSeeMoreLikeThis={handleSeeMoreLikeThis}
                  />
                ))}
              </div>
            </div>
          );
        })}

        {/* Live Algolia Prompt Suggestions inside Chat Panel */}
        {!isLoading && ALGOLIA_AGENT_ID && (
          <InstantSearch
            key={suggestionState.key}
            searchClient={searchClient}
            indexName={ALGOLIA_INDEX_NAME}
          >
            <ChatPanelSuggestions
              contextData={suggestionState.data}
              onSelect={(prompt) => handleSend(prompt)}
              disabled={isLoading}
            />
          </InstantSearch>
        )}

        {status === 'submitted' && (
          <div className="flex items-center gap-2 px-1 text-xs font-medium text-[#4d4d4d]">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#1C326B]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#1C326B] [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#1C326B] [animation-delay:300ms]" />
            <span>Thinking...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            Unable to reach the AI Agent right now ({error.message}). Please try
            again.
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-slate-200 bg-white p-3.5"
      >
        <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-[#1C326B]">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything..."
            disabled={isLoading}
            className="w-full bg-transparent text-[16px] text-[#4d4d4d] placeholder-slate-400 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="rounded-lg bg-[#FFB63F] p-2.5 text-[#1C326B] hover:brightness-95 disabled:opacity-40 transition"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-center !text-[11px] !text-slate-400">
          AI can make mistakes. Verify product details before ordering.
        </p>
      </form>
    </aside>
  );
}