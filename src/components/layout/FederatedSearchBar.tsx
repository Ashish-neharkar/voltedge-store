'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Search, X, Sparkles, Star, Truck, ArrowUpRight } from 'lucide-react';
import {
  InstantSearch,
  useSearchBox,
  useHits,
  useRefinementList,
  Configure,
} from 'react-instantsearch';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';

interface FederatedSearchBarProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAgent: (prompt: string) => void;
}

function FederatedSearchContent({
  onClose,
  onAskAgent,
}: {
  onClose: () => void;
  onAskAgent: (prompt: string) => void;
}) {
  const router = useRouter();
  const { query, refine } = useSearchBox();
  const { items: hits } = useHits<ProductHit>();
  const { items: brandItems, refine: refineBrand } = useRefinementList({
    attribute: 'brand',
    limit: 6,
  });

  const [inputValue, setInputValue] = useState(query);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 60);
  }, []);

  const handleChange = (val: string) => {
    setInputValue(val);
    refine(val);
  };

  const goToSearchResults = () => {
    const trimmed = inputValue.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
    onClose();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Search Input Bar: Left Search Icon (Redirect) + Input + Right Ask AI Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          goToSearchResults();
        }}
        className="flex items-center gap-3 rounded-xl border-2 border-[#1C326B] bg-white px-4 py-2.5 shadow-sm"
      >
        {/* Left Clickable Search Icon -> Redirects to /search */}
        <button
          type="button"
          onClick={goToSearchResults}
          title="Go to search results page"
          aria-label="Go to search results page"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#1C326B] hover:bg-slate-100 transition shrink-0"
        >
          <Search className="h-5 w-5" />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Search speakers, headphones, laptops, brands..."
          className="w-full bg-transparent text-[16px] text-[#4d4d4d] placeholder-slate-400 focus:outline-none"
        />

        {inputValue && (
          <button
            type="button"
            onClick={() => handleChange('')}
            className="rounded-md p-1.5 text-[#4d4d4d] hover:bg-slate-100"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Right Side Ask AI Button */}
        <button
          type="button"
          onClick={() => {
            onAskAgent(
              inputValue.trim() || 'Help me find the best electronics product'
            );
            onClose();
          }}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#FFB63F] px-4 py-2 text-[16px] font-bold text-[#1C326B] hover:brightness-95 transition shrink-0"
        >
          <Sparkles className="h-4 w-4" />
          <span>Ask AI</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white p-2 text-[#4d4d4d] hover:bg-slate-100 shrink-0"
          aria-label="Close search overlay"
        >
          <X className="h-4 w-4" />
        </button>
      </form>

      {/* Federated Dropdown Columns */}
      <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-12">
        {/* Left Column: Dynamic Brand Facets & Quick Actions */}
        <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 pb-4 md:pb-0 md:pr-6">
          <span className="block text-xs font-bold uppercase tracking-wider text-[#1C326B]">
            Filter by Brand
          </span>
          <ul className="mt-3 space-y-1.5">
            {brandItems.map((brand) => (
              <li key={brand.value}>
                <button
                  type="button"
                  onClick={() => refineBrand(brand.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[16px] transition ${
                    brand.isRefined
                      ? 'bg-[#1C326B] font-semibold text-white'
                      : 'text-[#4d4d4d] hover:bg-slate-100 hover:text-[#1C326B]'
                  }`}
                >
                  <span>{brand.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      brand.isRefined
                        ? 'bg-[#FFB63F] text-[#1C326B]'
                        : 'bg-slate-100 text-[#4d4d4d]'
                    }`}
                  >
                    {brand.count}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={goToSearchResults}
              className="flex w-full items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5 text-left text-[16px] font-semibold text-[#1C326B] hover:bg-slate-100 transition"
            >
              <span>Open Full Search Page</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right Column: Live Algolia Product Hits */}
        <div className="md:col-span-8">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1C326B]">
              {inputValue
                ? `Instant Results for "${inputValue}"`
                : 'Top Matching Products'}
            </span>
            <Link
              href={
                inputValue.trim()
                  ? `/search?q=${encodeURIComponent(inputValue.trim())}`
                  : '/search'
              }
              onClick={onClose}
              className="text-[18px] font-bold text-[#1C326B] hover:underline"
            >
              View all results →
            </Link>
          </div>

          {hits.length === 0 ? (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
              <p className="!text-[16px] !text-[#4d4d4d]">
                No products matched &ldquo;{inputValue}&rdquo;. Try another keyword or click{' '}
                <strong className="text-[#1C326B]">Ask AI</strong> for help.
              </p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {hits.slice(0, 4).map((hit) => (
                <Link
                  key={hit.objectID}
                  href={`/product/${encodeURIComponent(hit.objectID)}`}
                  onClick={onClose}
                  className="flex items-center gap-3.5 rounded-xl border border-slate-200 bg-white p-3 hover:border-[#1C326B] hover:shadow-sm transition !no-underline"
                >
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white p-1 border border-slate-100">
                    {hit.image ? (
                      <img
                        src={hit.image}
                        alt={hit.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-400">No img</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold uppercase text-[#1C326B]">
                        {hit.brand}
                      </span>
                      {hit.free_shipping && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-700">
                          <Truck className="h-3 w-3" /> Free Ship
                        </span>
                      )}
                    </div>
                    <h4 className="mt-0.5 line-clamp-1 text-[16px] font-bold text-[#4d4d4d]">
                      {hit.name}
                    </h4>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-[16px] font-extrabold text-[#1C326B]">
                        ${Number(hit.price || 0).toFixed(2)}
                      </span>
                      {typeof hit.rating === 'number' && hit.rating > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4d4d4d]">
                          <Star className="h-3.5 w-3.5 fill-[#FFB63F] text-[#FFB63F]" />
                          {hit.rating}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function FederatedSearchBar({
  isOpen,
  onClose,
  onAskAgent,
}: FederatedSearchBarProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-x-0 top-full z-50 border-b border-slate-200 bg-white shadow-2xl">
      <InstantSearch searchClient={searchClient} indexName={ALGOLIA_INDEX_NAME}>
        <Configure hitsPerPage={4} />
        <FederatedSearchContent onClose={onClose} onAskAgent={onAskAgent} />
      </InstantSearch>
    </div>
  );
}