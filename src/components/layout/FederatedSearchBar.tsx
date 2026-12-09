'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  ArrowUpRight,
  Sparkles,
  TrendingUp,
  Layers,
  ShoppingBag,
} from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';

interface FederatedSearchBarProps {
  onClose?: () => void;
  onAskAgent?: (prompt: string) => void;
  autoFocus?: boolean;
  variant?: 'overlay' | 'mobile-inline';
}

const TRENDING_QUERIES = [
  'Wireless Noise Cancelling Headphones',
  '4K Smart TV & Streaming',
  'Gaming Keyboard & Mouse',
  'Portable Bluetooth Speaker',
  'USB-C Fast Charger',
];

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function toCategorySlug(name: string): string {
  return encodeURIComponent(name.toLowerCase().replace(/\s+/g, '-'));
}

export default function FederatedSearchBar({
  onClose,
  onAskAgent,
  autoFocus = true,
  variant = 'overlay',
}: FederatedSearchBarProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [matchedCategories, setMatchedCategories] = useState<string[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(variant === 'overlay');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (autoFocus && variant === 'overlay') {
      inputRef.current?.focus();
    }
  }, [autoFocus, variant]);

  useEffect(() => {
    let cancelled = false;

    async function fetchFederatedResults() {
      setLoading(true);
      try {
        const { results } = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: query.trim(),
              hitsPerPage: 6,
              facets: ['categories'],
            },
          ],
        });

        const firstResult = results[0] as {
          hits?: ProductHit[];
          facets?: { categories?: Record<string, number> };
        };

        if (!cancelled) {
          setHits(firstResult?.hits || []);
          const facetCats = Object.keys(
            firstResult?.facets?.categories || {}
          ).slice(0, 5);
          setMatchedCategories(facetCats);
        }
      } catch (err) {
        console.error('Federated search error:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    const timer = setTimeout(fetchFederatedResults, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(
      trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search'
    );
    setIsDropdownOpen(false);
    onClose?.();
  };

  const handleSelectSuggestion = (term: string) => {
    setQuery(term);
    router.push(`/search?q=${encodeURIComponent(term)}`);
    setIsDropdownOpen(false);
    onClose?.();
  };

  return (
    <div className="relative w-full">
      {/* Search Input Row */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 focus-within:border-[#4F46E5] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#4F46E5]/15 transition"
      >
        <Search className="h-4 w-4 shrink-0 text-slate-500" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsDropdownOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsDropdownOpen(true);
          }}
          placeholder="Search laptops, smartphones, headphones, accessories..."
          className="w-full bg-transparent text-sm text-[#111827] placeholder-slate-400 focus:outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="rounded-full p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {onAskAgent && (
          <button
            type="button"
            onClick={() => {
              onAskAgent(
                query.trim()
                  ? `Help me find the best options for: ${query.trim()}`
                  : 'Help me find the right electronics product today.'
              );
              setIsDropdownOpen(false);
              onClose?.();
            }}
            className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#4F46E5]/10 px-2.5 py-1 text-xs font-semibold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white transition"
          >
            <Sparkles className="h-3 w-3" />
            <span>Ask AI</span>
          </button>
        )}

        {variant === 'overlay' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search bar"
            className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {/* Federated Autocomplete Panel */}
      {isDropdownOpen && (
        <div className="mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="grid grid-cols-1 divide-y divide-slate-100 md:grid-cols-12 md:divide-x md:divide-y-0">
            {/* Left Column: Query Suggestions & Matching Categories */}
            <div className="p-4 md:col-span-4 bg-[#F5F6FA]/60">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <TrendingUp className="h-3.5 w-3.5 text-[#4F46E5]" />
                <span>{query.trim() ? 'Suggested Searches' : 'Popular Searches'}</span>
              </div>

              <ul className="mt-2.5 space-y-1">
                {(query.trim()
                  ? [
                      query.trim(),
                      `${query.trim()} wireless`,
                      `${query.trim()} accessories`,
                      ...TRENDING_QUERIES.slice(0, 2),
                    ]
                  : TRENDING_QUERIES
                )
                  .slice(0, 5)
                  .map((suggestion) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        onClick={() => handleSelectSuggestion(suggestion)}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm text-[#4B5563] hover:bg-white hover:text-[#4F46E5] transition"
                      >
                        <span className="truncate">{suggestion}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                      </button>
                    </li>
                  ))}
              </ul>

              {matchedCategories.length > 0 && (
                <div className="mt-4 border-t border-slate-200/80 pt-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <Layers className="h-3.5 w-3.5 text-[#4F46E5]" />
                    <span>Categories</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {matchedCategories.map((cat) => (
                      <Link
                        key={cat}
                        href={`/category/${toCategorySlug(cat)}`}
                        onClick={() => {
                          setIsDropdownOpen(false);
                          onClose?.();
                        }}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5] transition"
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Live Product Previews */}
            <div className="p-4 md:col-span-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <ShoppingBag className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>
                    {query.trim()
                      ? `Matching Products for "${query.trim()}"`
                      : 'Featured Products'}
                  </span>
                </div>
                <Link
                  href={
                    query.trim()
                      ? `/search?q=${encodeURIComponent(query.trim())}`
                      : '/search'
                  }
                  onClick={() => {
                    setIsDropdownOpen(false);
                    onClose?.();
                  }}
                  className="text-xs font-semibold text-[#4F46E5] hover:underline"
                >
                  View all results →
                </Link>
              </div>

              {loading ? (
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-16 animate-pulse rounded-xl bg-[#F5F6FA]"
                    />
                  ))}
                </div>
              ) : hits.length === 0 ? (
                <p className="mt-6 text-center text-sm text-[#4B5563]">
                  No instant matches found. Try searching another keyword or ask
                  our AI Advisor.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {hits.map((item) => (
                    <Link
                      key={item.objectID}
                      href={`/product/${encodeURIComponent(item.objectID)}`}
                      onClick={() => {
                        setIsDropdownOpen(false);
                        onClose?.();
                      }}
                      className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-2.5 hover:border-[#4F46E5]/40 hover:bg-[#F5F6FA]/70 transition"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F5F6FA] p-1">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={decodeHtml(item.name)}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <ShoppingBag className="h-5 w-5 text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                          {item.brand || item.type || 'VoltEdge'}
                        </span>
                        <p className="truncate text-xs font-semibold text-[#111827]">
                          {decodeHtml(item.name)}
                        </p>
                        <span className="text-xs font-extrabold text-[#111827]">
                          ${Number(item.price || 0).toFixed(2)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}