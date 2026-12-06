'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Trash2,
  ShoppingBag,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  products?: {
    id: string;
    title: string;
    price: string;
    badge: string;
  }[];
}

interface AgentChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  externalPrompt: string | null;
  onClearExternalPrompt: () => void;
}

const STARTER_PROMPTS = [
  'Show me noise-cancelling headphones under $350',
  'Compare OLED vs QLED monitors for work & gaming',
  'Recommend a lightweight laptop under $1,500',
];

export default function AgentChatPanel({
  isOpen,
  onClose,
  externalPrompt,
  onClearExternalPrompt,
}: AgentChatPanelProps) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! Need help choosing the right laptop, phone, or audio gear? Ask me anything about our products.',
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const handleSend = (textToSend?: string) => {
    const cleanText = (textToSend ?? input).trim();
    if (!cleanText) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: cleanText,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: `Here are top matching products for "${cleanText}":`,
        products: [
          {
            id: 'p-101',
            title: 'Sony WH-1000XM6 ANC',
            price: '$349.00',
            badge: 'Top Rated',
          },
          {
            id: 'p-102',
            title: 'Bose QuietComfort Ultra',
            price: '$329.00',
            badge: 'Best Comfort',
          },
        ],
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 600);
  };

  useEffect(() => {
    if (externalPrompt && isOpen) {
      const timer = setTimeout(() => {
        handleSend(externalPrompt);
        onClearExternalPrompt();
      }, 0);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPrompt, isOpen]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  if (!isOpen) return null;

  return (
    <aside className="fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-slate-200 bg-white shadow-2xl lg:w-[30%]">
      {/* Header in #1C326B */}
      <div className="flex items-center justify-between bg-[#1C326B] px-4 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFB63F] text-[#1C326B]">
            <MessageSquare className="h-4 w-4 fill-current" />
          </div>
          <div>
            <h2 className="text-base font-bold leading-tight text-white">
              Shopping Assistant
            </h2>
            <span className="block text-xs text-slate-200">
              Instant Product Recommendations
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setMessages([
                {
                  id: 'reset',
                  role: 'assistant',
                  text: 'Chat cleared. How can I help you shop today?',
                },
              ])
            }
            title="Clear chat"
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

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto space-y-4 bg-white p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            <span className="mb-1 text-xs font-semibold text-[#4d4d4d]">
              {msg.role === 'assistant' ? 'Shopping Assistant' : 'You'}
            </span>

            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-[#1C326B] text-white rounded-br-sm'
                  : 'border border-slate-200 bg-slate-50 text-[#4d4d4d] rounded-bl-sm'
              }`}
            >
              <p
                className={`!text-[16px] ${
                  msg.role === 'user' ? '!text-white' : '!text-[#4d4d4d]'
                }`}
              >
                {msg.text}
              </p>

              {/* Inline Product Cards */}
              {msg.products && msg.products.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {msg.products.map((prod) => (
                    <div
                      key={prod.id}
                      className="rounded-xl border border-slate-200 bg-white p-2.5 hover:border-[#1C326B] transition"
                    >
                      <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-[#1C326B]">
                        {prod.badge}
                      </span>
                      <p className="mt-1 line-clamp-2 !text-[14px] font-bold !text-[#4d4d4d]">
                        {prod.title}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-extrabold text-[#1C326B]">
                          {prod.price}
                        </span>
                        <button
                          type="button"
                          aria-label="Add to cart"
                          className="rounded bg-[#FFB63F] p-1.5 text-[#1C326B] hover:brightness-95 transition"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-[#4d4d4d]">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#1C326B]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#1C326B] [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#1C326B] [animation-delay:300ms]" />
          </div>
        )}

        {/* Quick Starter Questions */}
        {messages.length === 1 && (
          <div className="pt-2 space-y-2">
            <span className="block text-xs font-bold uppercase tracking-wider text-[#1C326B]">
              Popular Questions:
            </span>
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-[15px] text-[#4d4d4d] hover:border-[#1C326B] hover:text-[#1C326B] transition"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Chat Input Form */}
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
            placeholder="Ask about products, specs, or deals..."
            className="w-full bg-transparent text-[16px] text-[#4d4d4d] placeholder-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-lg bg-[#FFB63F] p-2.5 text-[#1C326B] hover:brightness-95 disabled:opacity-40 transition"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </aside>
  );
}