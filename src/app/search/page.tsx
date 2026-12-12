'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  X,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Plus,
  Minus,
  ArrowUpRight,
} from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';
import { useCart } from '@/context/CartContext';
import { useChat } from '@/context/ChatContext';

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

interface SearchFaqItem {
  id: string;
  question: string;
  answer: string;
}

const SEARCH_FAQS: SearchFaqItem[] = [
  {
    id: 'faq-warranty',
    question: 'Are VoltEdge electronics and accessories covered under warranty?',
    answer:
      'Yes, all authentic VoltEdge products—including laptops, smartphones, wireless headphones, and charging accessories—include a 1-Year Official Manufacturer Warranty covering any hardware or technical defects.',
  },
  {
    id: 'faq-shipping',
    question: 'How long does shipping take and when is it free?',
    answer:
      'Standard express delivery takes 2–4 business days across the continental US. Orders over $99—as well as any item marked with a Free Shipping badge—qualify for complimentary express shipping at checkout.',
  },
  {
    id: 'faq-returns',
    question: 'Can I return or exchange my order if it does not fit my setup?',
    answer:
      'Absolutely. We offer hassle-free 30-day returns and exchanges on all items in original condition. Simply initiate a return label from your order confirmation or reach out to our 24/7 support team.',
  },
];

const DEFAULT_SUGGESTIONS = [
  'Wireless Noise Cancelling Headphones',
  'Gaming Keyboard & Mouse',
  'USB-C Fast Charger',
];

type SortOption = 'relevance' | 'price_asc' | 'price_desc' | 'popularity';

function getProductBadge(product: ProductHit): {
  label: string;
  className: string;
} | null {
  if (product.price > 0 && product.price < 60) {
    return {
      label: 'Sale',
      className: 'bg-[#F59E0B] text-[#111827]',
    };
  }
  if (product.free_shipping) {
    return {
      label: 'Free Shipping',
      className: 'bg-emerald-700 text-white',
    };
  }
  if (typeof product.popularity === 'number' && product.popularity > 5000) {
    return {
      label: 'Best Value',
      className: 'bg-[#4F46E5] text-white',
    };
  }
  return null;
}

function SearchResultsContent({
  initialQuery,
  initialCategory,
}: {
  initialQuery: string;
  initialCategory: string;
}) {
  const router = useRouter();
  const { isChatOpen } = useChat();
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

  const getItemQuantity = (objectID: string): number => {
    if (!Array.isArray(cartContext.items)) return 0;
    const found = cartContext.items.find(
      (item) =>
        item.objectID === objectID || item.product?.objectID === objectID
    );
    return found?.quantity || 0;
  };

  const handleIncreaseQty = (product: ProductHit, currentQty: number) => {
    if (currentQty === 0) {
      cartContext.addToCart(product, 1);
    } else if (typeof cartContext.updateQuantity === 'function') {
      cartContext.updateQuantity(product.objectID, currentQty + 1);
    } else {
      cartContext.addToCart(product, 1);
    }
  };

  const handleDecreaseQty = (objectID: string, currentQty: number) => {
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

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [brandSearch, setBrandSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [freeShippingOnly, setFreeShippingOnly] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [hitsPerPage, setHitsPerPage] = useState<number>(12);
  const [page, setPage] = useState<number>(0);

  const [hits, setHits] = useState<ProductHit[]>([]);
  const [totalHits, setTotalHits] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [categoryFacets, setCategoryFacets] = useState<Record<string, number>>({});
  const [brandFacets, setBrandFacets] = useState<Record<string, number>>({});
  const [settledRequestKey, setSettledRequestKey] = useState<string>('');

  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const [catOpen, setCatOpen] = useState(true);
  const [brandOpen, setBrandOpen] = useState(true);
  const [priceOpen, setPriceOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = queryInput.trim();
      if (trimmed !== activeQuery) {
        setActiveQuery(trimmed);
        setPage(0);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [queryInput, activeQuery]);

  const currentRequestKey = JSON.stringify({
    activeQuery: activeQuery.trim(),
    selectedCategories,
    selectedBrands,
    freeShippingOnly,
    minPrice,
    maxPrice,
    hitsPerPage,
    page,
    sortBy,
  });

  const loading = settledRequestKey !== currentRequestKey;

  useEffect(() => {
    let cancelled = false;

    async function runSearch() {
      try {
        const facetFilters: (string | string[])[] = [];

        if (selectedCategories.length > 0) {
          facetFilters.push(
            selectedCategories.map((cat) => `categories:${cat}`)
          );
        }
        if (selectedBrands.length > 0) {
          facetFilters.push(selectedBrands.map((brand) => `brand:${brand}`));
        }
        if (freeShippingOnly) {
          facetFilters.push('free_shipping:true');
        }

        const numericFilters: string[] = [];
        const minVal = parseFloat(minPrice);
        const maxVal = parseFloat(maxPrice);
        if (!Number.isNaN(minVal) && minVal >= 0) {
          numericFilters.push(`price >= ${minVal}`);
        }
        if (!Number.isNaN(maxVal) && maxVal > 0) {
          numericFilters.push(`price <= ${maxVal}`);
        }

        const { results } = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: activeQuery.trim(),
              hitsPerPage,
              page,
              facets: ['categories', 'brand', 'free_shipping'],
              facetFilters,
              numericFilters,
            },
          ],
        });

        if (cancelled) return;

        const res = results[0] as {
          hits?: ProductHit[];
          nbHits?: number;
          nbPages?: number;
          facets?: {
            categories?: Record<string, number>;
            brand?: Record<string, number>;
          };
        };

        const rawHits = res?.hits || [];
        const sortedHits = [...rawHits];
        if (sortBy === 'price_asc') {
          sortedHits.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
        } else if (sortBy === 'price_desc') {
          sortedHits.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
        } else if (sortBy === 'popularity') {
          sortedHits.sort(
            (a, b) => Number(b.popularity || 0) - Number(a.popularity || 0)
          );
        }

        setHits(sortedHits);
        setTotalHits(res?.nbHits || 0);
        setTotalPages(res?.nbPages || 0);
        setCategoryFacets(res?.facets?.categories || {});
        setBrandFacets(res?.facets?.brand || {});

        if (activeQuery.trim()) {
          const dynamicTitles = rawHits
            .slice(0, 3)
            .map((h) => decodeHtml(h.name).split(' - ')[0].trim());
          const uniqueSuggestions = Array.from(
            new Set([
              ...dynamicTitles,
              `${activeQuery.trim()} wireless`,
              `${activeQuery.trim()} pro`,
            ])
          ).slice(0, 3);
          setSuggestions(uniqueSuggestions);
        } else {
          setSuggestions(DEFAULT_SUGGESTIONS);
        }
      } catch (err) {
        console.error('Error fetching search results:', err);
      } finally {
        if (!cancelled) {
          setSettledRequestKey(currentRequestKey);
        }
      }
    }

    runSearch();
    return () => {
      cancelled = true;
    };
  }, [
    currentRequestKey,
    activeQuery,
    selectedCategories,
    selectedBrands,
    freeShippingOnly,
    minPrice,
    maxPrice,
    hitsPerPage,
    page,
    sortBy,
  ]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    setActiveQuery(trimmed);
    setPage(0);
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (trimmed) params.set('q', trimmed);
    if (selectedCategories[0]) params.set('category', selectedCategories[0]);
    router.replace(`/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handlePickSuggestion = (term: string) => {
    setQueryInput(term);
    setActiveQuery(term);
    setPage(0);
    setShowSuggestions(false);
  };

  const toggleCategory = (cat: string) => {
    setPage(0);
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleBrand = (brand: string) => {
    setPage(0);
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedBrands([]);
    setBrandSearch('');
    setMinPrice('');
    setMaxPrice('');
    setFreeShippingOnly(false);
    setPage(0);
  };

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    selectedBrands.length > 0 ||
    freeShippingOnly ||
    minPrice.trim() !== '' ||
    maxPrice.trim() !== '';

  const filteredBrandEntries = Object.entries(brandFacets)
    .filter(([brand]) =>
      brand.toLowerCase().includes(brandSearch.trim().toLowerCase())
    )
    .slice(0, 12);

  const categoryEntries = Object.entries(categoryFacets).slice(0, 10);

  const renderFilterSections = (idPrefix: string) => (
    <div className="min-w-0 space-y-6">
      {/* Categories Filter */}
      <div className="min-w-0 border-b border-slate-200/80 pb-5">
        <button
          type="button"
          onClick={() => setCatOpen((prev) => !prev)}
          aria-expanded={catOpen}
          aria-controls={`${idPrefix}-categories-panel`}
          className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-[#111827]"
        >
          <span>Categories</span>
          {catOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {catOpen && (
          <fieldset
            id={`${idPrefix}-categories-panel`}
            className="mt-3 min-w-0 space-y-2"
          >
            <legend className="sr-only">Filter by Category</legend>
            {categoryEntries.length === 0 ? (
              <p className="text-xs text-[#4B5563]">No categories available</p>
            ) : (
              categoryEntries.map(([cat]) => {
                const checkboxId = `${idPrefix}-cat-${cat.replace(/\s+/g, '-')}`;
                const checked = selectedCategories.includes(cat);
                return (
                  <label
                    key={cat}
                    htmlFor={checkboxId}
                    title={cat}
                    className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg py-1 text-xs text-[#4B5563] hover:text-[#111827]"
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
                    />
                    <span className="min-w-0 flex-1 truncate font-medium text-[#111827]">
                      {cat}
                    </span>
                  </label>
                );
              })
            )}
          </fieldset>
        )}
      </div>

      {/* Brands Filter */}
      <div className="min-w-0 border-b border-slate-200/80 pb-5">
        <button
          type="button"
          onClick={() => setBrandOpen((prev) => !prev)}
          aria-expanded={brandOpen}
          aria-controls={`${idPrefix}-brands-panel`}
          className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-[#111827]"
        >
          <span>Brands</span>
          {brandOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {brandOpen && (
          <div id={`${idPrefix}-brands-panel`} className="mt-3 min-w-0 space-y-2.5">
            <label htmlFor={`${idPrefix}-brand-search`} className="sr-only">
              Search brands
            </label>
            <input
              id={`${idPrefix}-brand-search`}
              type="text"
              value={brandSearch}
              onChange={(e) => setBrandSearch(e.target.value)}
              placeholder="Search brands..."
              className="w-full rounded-lg border border-slate-200 bg-[#F5F6FA] px-3 py-1.5 text-xs text-[#111827] placeholder-slate-400 focus:border-[#4F46E5] focus:bg-white focus:outline-none"
            />

            <fieldset className="max-h-52 min-w-0 space-y-1.5 overflow-y-auto pr-1">
              <legend className="sr-only">Filter by Brand</legend>
              {filteredBrandEntries.length === 0 ? (
                <p className="text-xs text-[#4B5563]">No matching brands</p>
              ) : (
                filteredBrandEntries.map(([brand]) => {
                  const checkboxId = `${idPrefix}-brand-${brand.replace(
                    /\s+/g,
                    '-'
                  )}`;
                  const checked = selectedBrands.includes(brand);
                  return (
                    <label
                      key={brand}
                      htmlFor={checkboxId}
                      title={brand}
                      className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg py-1 text-xs text-[#4B5563] hover:text-[#111827]"
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleBrand(brand)}
                        className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
                      />
                      <span className="min-w-0 flex-1 truncate font-medium text-[#111827]">
                        {brand}
                      </span>
                    </label>
                  );
                })
              )}
            </fieldset>
          </div>
        )}
      </div>

      {/* Price Range Filter */}
      <div className="min-w-0 border-b border-slate-200/80 pb-5">
        <button
          type="button"
          onClick={() => setPriceOpen((prev) => !prev)}
          aria-expanded={priceOpen}
          aria-controls={`${idPrefix}-price-panel`}
          className="flex w-full cursor-pointer items-center justify-between text-left text-sm font-bold text-[#111827]"
        >
          <span>Price Range</span>
          {priceOpen ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {priceOpen && (
          <div id={`${idPrefix}-price-panel`} className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-min-price`}
                  className="mb-1 block text-[11px] font-medium text-[#4B5563]"
                >
                  Min ($)
                </label>
                <input
                  id={`${idPrefix}-min-price`}
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(0);
                  }}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-max-price`}
                  className="mb-1 block text-[11px] font-medium text-[#4B5563]"
                >
                  Max ($)
                </label>
                <input
                  id={`${idPrefix}-max-price`}
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(0);
                  }}
                  placeholder="2000"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Under $50', min: '', max: '50' },
                { label: '$50 – $200', min: '50', max: '200' },
                { label: '$200+', min: '200', max: '' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setMinPrice(preset.min);
                    setMaxPrice(preset.max);
                    setPage(0);
                  }}
                  className="cursor-pointer rounded-full border border-slate-200 bg-[#F5F6FA] px-2.5 py-1 text-[11px] font-medium text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5] transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Free Shipping Toggle */}
      <div>
        <span className="block text-sm font-bold text-[#111827]">Shipping</span>
        <label
          htmlFor={`${idPrefix}-free-shipping`}
          className="mt-3 flex cursor-pointer items-center justify-between gap-2"
        >
          <span className="text-xs font-medium text-[#4B5563]">
            Free Shipping Only
          </span>
          <input
            id={`${idPrefix}-free-shipping`}
            type="checkbox"
            checked={freeShippingOnly}
            onChange={(e) => {
              setFreeShippingOnly(e.target.checked);
              setPage(0);
            }}
            className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
          />
        </label>
      </div>
    </div>
  );

  const displayedCount = hits.length;

  return (
    <div className="bg-white">
      {/* Top Search Banner */}
      <section
        aria-label="Catalog search"
        className="relative z-30 border-b border-slate-200/80 bg-gradient-to-r from-[#F5F6FA] via-[#EEF0F8] to-[#F5F6FA]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <svg className="h-full w-full opacity-55">
            <defs>
              <pattern
                id="voltedge-cube-pattern"
                width="72"
                height="84"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M36 0 L72 21 L72 63 L36 84 L0 63 L0 21 Z M36 0 L36 42 M36 42 L72 63 M36 42 L0 63 M0 21 L36 42 L72 21"
                  fill="none"
                  stroke="#C7D2FE"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill="url(#voltedge-cube-pattern)"
            />
          </svg>
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div ref={searchBoxRef} className="relative mx-auto max-w-3xl">
            <form
              onSubmit={handleSearchSubmit}
              className={`flex items-center gap-2 border border-slate-200 bg-white p-1.5 shadow-sm transition ${
                showSuggestions && suggestions.length > 0
                  ? 'rounded-t-2xl border-b-slate-100 ring-2 ring-[#4F46E5]/15'
                  : 'rounded-2xl focus-within:border-[#4F46E5] focus-within:ring-2 focus-within:ring-[#4F46E5]/15'
              }`}
            >
              <label htmlFor="catalog-search-input" className="sr-only">
                Search products
              </label>
              <Search
                className="ml-3 h-4 w-4 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="catalog-search-input"
                type="text"
                autoComplete="off"
                value={queryInput}
                onFocus={() => setShowSuggestions(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowSuggestions(false);
                }}
                onChange={(e) => {
                  setQueryInput(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search laptops, wireless headphones, smartphones, accessories..."
                className="min-w-0 w-full bg-transparent px-2 py-2 text-sm text-[#111827] placeholder-slate-400 focus:outline-none"
              />
              {queryInput && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryInput('');
                    setActiveQuery('');
                    setPage(0);
                  }}
                  aria-label="Clear search query"
                  className="shrink-0 cursor-pointer rounded-full p-1.5 text-slate-400 hover:bg-[#F5F6FA] hover:text-[#111827]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded-xl bg-[#4F46E5] px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm font-bold text-white hover:bg-[#4338CA] transition"
              >
                Search
              </button>
            </form>

            {showSuggestions && suggestions.length > 0 ? (
              <div
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 top-full z-50 overflow-hidden rounded-b-2xl border border-t-0 border-slate-200 bg-white shadow-xl"
              >
                <ul className="divide-y divide-slate-100">
                  {suggestions.slice(0, 3).map((suggestion) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        onClick={() => handlePickSuggestion(suggestion)}
                        className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-xs sm:text-sm text-[#111827] hover:bg-[#EEF0F8]/70 hover:text-[#4F46E5] transition"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Search
                            className="h-3.5 w-3.5 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                          <span className="truncate">{suggestion}</span>
                        </span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p
                aria-live="polite"
                className="mt-3 text-xs font-medium text-[#4B5563]"
              >
                {loading
                  ? 'Updating results...'
                  : `Displaying ${displayedCount} of ${totalHits.toLocaleString()} Results${
                      activeQuery ? ` for "${activeQuery}"` : ''
                    }`}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Main 2-Column Search Catalog */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT SIDEBAR: Faceted Filters (Widens to 4 cols when AI panel is open so labels never cut off) */}
          <aside
            aria-label="Product filters"
            className={`hidden lg:block min-w-0 ${
              isChatOpen ? 'lg:col-span-4' : 'lg:col-span-3'
            }`}
          >
            <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-white p-4 xl:p-5 shadow-2xs">
              <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <h2 className="text-base font-extrabold text-[#111827]">
                  Filters
                </h2>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="cursor-pointer text-xs font-semibold text-[#4F46E5] hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              {renderFilterSections('desktop')}
            </div>
          </aside>

          {/* RIGHT CONTENT AREA */}
          <div
            className={`min-w-0 ${
              isChatOpen ? 'lg:col-span-8' : 'lg:col-span-9'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#111827] hover:border-[#4F46E5] lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Filters</span>
                </button>

                {selectedCategories.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F5F6FA] px-3 py-1 text-xs font-medium text-[#111827]"
                  >
                    <span>{cat}</span>
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      aria-label={`Remove category filter ${cat}`}
                      className="cursor-pointer rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-[#111827]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}

                {selectedBrands.map((brand) => (
                  <span
                    key={brand}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F5F6FA] px-3 py-1 text-xs font-medium text-[#111827]"
                  >
                    <span>{brand}</span>
                    <button
                      type="button"
                      onClick={() => toggleBrand(brand)}
                      aria-label={`Remove brand filter ${brand}`}
                      className="cursor-pointer rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-[#111827]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}

                {freeShippingOnly && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F5F6FA] px-3 py-1 text-xs font-medium text-[#111827]">
                    <span>Free Shipping</span>
                    <button
                      type="button"
                      onClick={() => setFreeShippingOnly(false)}
                      aria-label="Remove Free Shipping filter"
                      className="cursor-pointer rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-[#111827]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                )}

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="cursor-pointer text-xs font-bold text-[#4F46E5] hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Sort By + Hits Per Page (12, 24, 36) */}
              <div className="flex items-center gap-2 ml-auto">
                <div>
                  <label htmlFor="sort-by-select" className="sr-only">
                    Sort products by
                  </label>
                  <select
                    id="sort-by-select"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortOption);
                      setPage(0);
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#111827] focus:border-[#4F46E5] focus:outline-none sm:px-3"
                  >
                    <option value="relevance">Sort by: Relevance</option>
                    <option value="popularity">Sort by: Most Popular</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="hits-per-page-select" className="sr-only">
                    Results per page
                  </label>
                  <select
                    id="hits-per-page-select"
                    value={hitsPerPage}
                    onChange={(e) => {
                      setHitsPerPage(Number(e.target.value));
                      setPage(0);
                    }}
                    className="cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#111827] focus:border-[#4F46E5] focus:outline-none sm:px-3"
                  >
                    <option value={12}>12 per page</option>
                    <option value={24}>24 per page</option>
                    <option value={36}>36 per page</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Responsive Product Grid: 1 col mobile, 2 cols tablet, 3 cols desktop (2 cols when AI panel open) */}
            {loading ? (
              <div
                className={`grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 ${
                  isChatOpen ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
                }`}
              >
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-80 animate-pulse rounded-2xl bg-[#F5F6FA]"
                  />
                ))}
              </div>
            ) : hits.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-[#F5F6FA] px-6 py-16 text-center">
                <h2 className="text-lg font-extrabold text-[#111827]">
                  No products matched your search
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4B5563]">
                  Try clearing some active filters or searching for another
                  category like Headphones, Laptops, or Chargers.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 inline-flex cursor-pointer items-center rounded-xl bg-[#4F46E5] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4338CA] transition"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 ${
                  isChatOpen ? 'lg:grid-cols-2' : 'lg:grid-cols-3'
                }`}
              >
                {hits.map((product) => {
                  const cartQty = getItemQuantity(product.objectID);
                  const cleanName = decodeHtml(product.name);
                  const cleanDesc = decodeHtml(
                    product.description ||
                      'Engineered for everyday reliability with official manufacturer warranty.'
                  );
                  const badge = getProductBadge(product);
                  const productHref = `/product/${encodeURIComponent(
                    product.objectID
                  )}`;

                  return (
                    <article
                      key={product.objectID}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-[#4F46E5]/50 hover:shadow-md transition"
                    >
                      <div>
                        <div className="relative flex h-44 sm:h-48 items-center justify-center rounded-xl bg-[#F5F6FA] p-4">
                          {badge && (
                            <span
                              className={`absolute left-2.5 top-2.5 z-10 rounded-md px-2.5 py-0.5 text-[10px] font-bold tracking-wide ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          )}

                          <Link
                            href={productHref}
                            className="flex h-full w-full cursor-pointer items-center justify-center"
                          >
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={cleanName}
                                className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-300"
                              />
                            ) : (
                              <span className="text-xs text-slate-400">
                                No Image
                              </span>
                            )}
                          </Link>
                        </div>

                        <h3 className="mt-3.5">
                          <Link
                            href={productHref}
                            className="line-clamp-1 cursor-pointer text-sm font-bold text-[#111827] hover:text-[#4F46E5] transition !no-underline"
                          >
                            {cleanName}
                          </Link>
                        </h3>

                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4B5563]">
                          {cleanDesc}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-base font-extrabold text-[#111827]">
                            ${Number(product.price || 0).toFixed(2)}
                          </span>
                          {badge?.label === 'Sale' && (
                            <span className="text-[11px] text-slate-400 line-through">
                              ${(Number(product.price || 0) * 1.2).toFixed(2)}
                            </span>
                          )}
                        </div>

                        {cartQty > 0 ? (
                          <div
                            role="group"
                            aria-label={`Quantity in cart for ${cleanName}`}
                            className="inline-flex shrink-0 items-center rounded-lg border border-[#4F46E5] bg-[#EEF0F8] text-[#111827]"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                handleDecreaseQty(product.objectID, cartQty)
                              }
                              aria-label={`Decrease quantity of ${cleanName}`}
                              className="cursor-pointer px-2.5 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white rounded-l-md transition"
                            >
                              −
                            </button>
                            <span className="min-w-6 text-center text-xs font-extrabold text-[#111827]">
                              {cartQty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleIncreaseQty(product, cartQty)}
                              aria-label={`Increase quantity of ${cleanName}`}
                              className="cursor-pointer px-2.5 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white rounded-r-md transition"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleIncreaseQty(product, 0)}
                            aria-label={`Add ${cleanName} to cart`}
                            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4338CA] transition"
                          >
                            <ShoppingCart
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Add to Cart</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav
                aria-label="Search results pagination"
                className="mt-10 flex flex-wrap items-center justify-center gap-1.5 px-2 sm:gap-2"
              >
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  aria-label="Previous page"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>

                {Array.from({ length: Math.min(4, totalPages) }).map((_, i) => {
                  const visiblePages = Math.min(4, totalPages);
                  const pageIndex =
                    totalPages <= visiblePages
                      ? i
                      : Math.max(
                          0,
                          Math.min(
                            totalPages - visiblePages,
                            page - Math.floor(visiblePages / 2)
                          )
                        ) + i;
                  const isCurrent = pageIndex === page;
                  return (
                    <button
                      key={pageIndex}
                      type="button"
                      onClick={() => setPage(pageIndex)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`h-8 min-w-8 cursor-pointer rounded-lg px-2 text-xs font-bold transition sm:px-2.5 ${
                        isCurrent
                          ? 'bg-[#4F46E5] text-white'
                          : 'border border-slate-200 bg-white text-[#111827] hover:border-[#4F46E5]'
                      }`}
                    >
                      {pageIndex + 1}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Next page"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4F46E5] hover:border-[#4F46E5] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* FAQ Accordion Section */}
      <section
        aria-labelledby="search-faq-heading"
        className="border-t border-slate-200/80 bg-white"
      >
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2
              id="search-faq-heading"
              className="text-xl font-extrabold tracking-tight text-[#111827] sm:text-2xl"
            >
              Frequently Asked Questions
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563]">
              Find answers about VoltEdge products, shipping, and warranty
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {SEARCH_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              const panelId = `${faq.id}-panel`;
              const buttonId = `${faq.id}-button`;

              return (
                <div
                  key={faq.id}
                  className={`overflow-hidden rounded-2xl border transition ${
                    isOpen
                      ? 'border-slate-200 border-l-4 border-l-[#4F46E5] bg-[#F5F6FA]'
                      : 'border-slate-200/90 bg-white hover:border-slate-300'
                  }`}
                >
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenFaqIndex((prev) => (prev === idx ? null : idx))
                      }
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
                    >
                      <span>{faq.question}</span>
                      <span className="shrink-0 text-[#111827]">
                        {isOpen ? (
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      className="px-5 pb-4 text-xs sm:text-sm leading-relaxed text-[#4B5563]"
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/50 lg:hidden"
        >
          <div className="max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-[#111827]">
                Filters
              </h2>
              <div className="flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="cursor-pointer text-xs font-bold text-[#4F46E5]"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="cursor-pointer rounded-full p-1.5 text-slate-500 hover:bg-[#F5F6FA]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {renderFilterSections('mobile')}

            <div className="mt-6 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full cursor-pointer rounded-xl bg-[#4F46E5] py-3 text-sm font-bold text-white hover:bg-[#4338CA]"
              >
                Show {totalHits.toLocaleString()} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SearchResultsRouteSync() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || '';

  return (
    <SearchResultsContent
      key={`${initialQuery}|${initialCategory}`}
      initialQuery={initialQuery}
      initialCategory={initialCategory}
    />
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-2xl bg-[#F5F6FA]" />
        </div>
      }
    >
      <SearchResultsRouteSync />
    </Suspense>
  );
}