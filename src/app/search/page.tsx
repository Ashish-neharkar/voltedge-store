'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { PromptSuggestions } from 'react-instantsearch';

import {
  InstantSearch,
  SearchBox,
  Hits,
  RefinementList,
  ToggleRefinement,
  Pagination,
  Stats,
  Configure,
  ClearRefinements,
  useSearchBox,
  useRefinementList,
} from 'react-instantsearch';
import { Star, Truck, ShoppingCart } from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ALGOLIA_AGENT_ID, ProductHit, ALGOLIA_PROMPT_SUGGESTIONS_ID } from '@/lib/algolia';
import { useChat } from '@/context/ChatContext';
import { useCart } from '@/context/CartContext';

function UrlParamSync({
  initialQuery,
  initialCategory,
}: {
  initialQuery: string;
  initialCategory: string;
}) {
  const { refine: refineQuery } = useSearchBox();
  const { refine: refineCategory, items } = useRefinementList({
    attribute: 'categories',
  });

  useEffect(() => {
    refineQuery(initialQuery);
  }, [initialQuery, refineQuery]);

  useEffect(() => {
    if (initialCategory && items.length > 0) {
      const match = items.find(
        (i) => i.value.toLowerCase() === initialCategory.toLowerCase()
      );
      if (match && !match.isRefined) {
        refineCategory(match.value);
      }
    }
  }, [initialCategory, items, refineCategory]);

  return null;
}

function ProductCard({ hit }: { hit: ProductHit }) {
  const { addToCart } = useCart();

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#1C326B] transition">
      <div>
        <Link
          href={`/product/${encodeURIComponent(hit.objectID)}`}
          className="block !no-underline"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
              {hit.brand || 'Electronics'}
            </span>
            {hit.type && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#4d4d4d]">
                {hit.type}
              </span>
            )}
          </div>

          {/* Product Image */}
          <div className="my-4 flex h-44 items-center justify-center rounded-lg bg-white p-2">
            {hit.image ? (
              <img
                src={hit.image}
                alt={hit.name}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <span className="text-sm text-[#4d4d4d]">No Image Available</span>
            )}
          </div>

          <h3 className="line-clamp-2 text-[17px] font-bold text-[#4d4d4d]">
            {hit.name}
          </h3>

          <p className="mt-1.5 line-clamp-2 !text-[15px] !text-[#4d4d4d]">
            {hit.description}
          </p>
        </Link>

        <div className="mt-3 flex items-center gap-3">
          {typeof hit.rating === 'number' && hit.rating > 0 && (
            <div className="flex items-center gap-1 text-sm font-semibold text-[#4d4d4d]">
              <Star className="h-4 w-4 fill-[#FFB63F] text-[#FFB63F]" />
              <span>{hit.rating} / 5</span>
            </div>
          )}
          {hit.free_shipping && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
              <Truck className="h-3.5 w-3.5" />
              Free Shipping
            </span>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="text-xl font-extrabold text-[#1C326B]">
          ${Number(hit.price || 0).toFixed(2)}
        </span>
        <button
          type="button"
          onClick={() => addToCart(hit, 1)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB63F] px-4 py-2 text-[16px] font-bold text-[#1C326B] hover:brightness-95 transition"
        >
          <ShoppingCart className="h-4 w-4" />
          Add to Cart
        </button>
      </div>
    </div>
  );
}

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('category') || '';
  const { isChatOpen, askAgent } = useChat();

  return (
    <InstantSearch searchClient={searchClient} indexName={ALGOLIA_INDEX_NAME}>
      <Configure hitsPerPage={12} />
      <UrlParamSync initialQuery={qParam} initialCategory={categoryParam} />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Search & Stats Bar */}
        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-extrabold text-[#1C326B]">
            Search Electronics Catalog
          </h1>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full max-w-xl">
              <SearchBox
                placeholder="Refine your search..."
                classNames={{
                  root: 'w-full',
                  form: 'flex items-center rounded-xl border-2 border-[#1C326B] bg-white px-3 py-2',
                  input:
                    'w-full bg-transparent text-[16px] text-[#4d4d4d] focus:outline-none',
                  submit: 'text-[#1C326B] px-2',
                  reset: 'text-[#4d4d4d] px-1',
                }}
              />
            </div>
            <Stats
              classNames={{
                root: 'text-[16px] font-medium text-[#4d4d4d]',
              }}
            />
            {/* User-Intent AI Prompt Suggestions (updates dynamically with query, filters & hits) */}
{ALGOLIA_AGENT_ID && (
  <div className="mt-4">
    <PromptSuggestions
      agentId={ALGOLIA_AGENT_ID}
      configurationId={ALGOLIA_PROMPT_SUGGESTIONS_ID}
      transformHits={(hits) =>
        hits.slice(0, 5).map((hit) => ({
          objectID: hit.objectID,
          name: hit.name,
          brand: hit.brand,
          type: hit.type,
          categories: hit.categories,
          price: hit.price,
          rating: hit.rating,
        }))
      }
      onSuggestionClick={(prompt) => askAgent(prompt)}
      translations={{
        headerTitle: 'AI Shopping Suggestions based on your search:',
      }}
      classNames={{
        root: 'flex flex-wrap items-center gap-2',
        header: 'w-full mb-1',
        headerTitle:
          'text-xs font-bold uppercase tracking-wider text-[#1C326B]',
        suggestion:
          'rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-medium text-[#1C326B] hover:border-[#1C326B] hover:bg-[#1C326B] hover:text-white transition cursor-pointer',
        skeleton: 'flex flex-wrap gap-2',
        skeletonItem:
          'h-8 w-52 animate-pulse rounded-full bg-slate-100',
      }}
    />
  </div>
)}
          </div>
        </div>

        {/* Main Facets + Hits Layout */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Sidebar Filters */}
          <aside className="lg:col-span-3 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1C326B]">Filters</h2>
              <ClearRefinements
                translations={{ resetButtonText: 'Clear all' }}
                classNames={{
                  button:
                    'text-sm font-semibold text-[#1C326B] hover:underline disabled:opacity-40',
                }}
              />
            </div>

            {/* Category Filter (Mapped directly to Algolia `categories` array field) */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1C326B]">
                Category
              </h3>
              <RefinementList
                attribute="categories"
                limit={8}
                showMore
                classNames={{
                  list: 'space-y-2',
                  label:
                    'flex cursor-pointer items-center justify-between text-[16px] text-[#4d4d4d]',
                  checkbox: 'mr-2 accent-[#1C326B]',
                  count:
                    'rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#4d4d4d]',
                  showMore:
                    'mt-3 text-sm font-semibold text-[#1C326B] hover:underline',
                }}
              />
            </div>

            {/* Brand Filter */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1C326B]">
                Brand
              </h3>
              <RefinementList
                attribute="brand"
                searchable
                searchablePlaceholder="Filter brands..."
                limit={8}
                classNames={{
                  searchBox: 'mb-3',
                  list: 'space-y-2',
                  label:
                    'flex cursor-pointer items-center justify-between text-[16px] text-[#4d4d4d]',
                  checkbox: 'mr-2 accent-[#1C326B]',
                  count:
                    'rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#4d4d4d]',
                }}
              />
            </div>

            {/* Price Range Filter */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#1C326B]">
                Price Range
              </h3>
              <RefinementList
                attribute="price_range"
                classNames={{
                  list: 'space-y-2',
                  label:
                    'flex cursor-pointer items-center justify-between text-[16px] text-[#4d4d4d]',
                  checkbox: 'mr-2 accent-[#1C326B]',
                  count:
                    'rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#4d4d4d]',
                }}
              />
            </div>

            {/* Free Shipping Toggle */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <ToggleRefinement
                attribute="free_shipping"
                label="Free Shipping Only"
                classNames={{
                  label:
                    'flex cursor-pointer items-center gap-2 text-[16px] font-semibold text-[#4d4d4d]',
                  checkbox: 'accent-[#1C326B] h-4 w-4',
                }}
              />
            </div>
          </aside>

          {/* Product Results Grid: 3 columns normally, 2 columns when chat drawer is open */}
          <div className="lg:col-span-9">
            <Hits
              hitComponent={ProductCard}
              classNames={{
                list: isChatOpen
                  ? 'grid grid-cols-1 gap-6 sm:grid-cols-2'
                  : 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3',
              }}
            />

            <div className="mt-10 flex justify-center">
              <Pagination
                classNames={{
                  list: 'flex items-center gap-2',
                  item: 'ais-Pagination-item overflow-hidden rounded-lg border border-slate-200 bg-white',
                  selectedItem: 'ais-Pagination-item--selected',
                  link: 'ais-Pagination-link block px-3.5 py-2 !text-[16px] font-bold text-[#1C326B] !no-underline',
                  disabledItem: 'opacity-40 pointer-events-none',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </InstantSearch>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-[16px] text-[#4d4d4d]">
          Loading catalog...
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}