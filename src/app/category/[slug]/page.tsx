'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowRight,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  X,
  Sparkles,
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

interface DepartmentConfig {
  slug: string;
  label: string;
  headline: string;
  subtitle: string;
  baseQuery: string;
  algoliaCategory?: string;
  subcategories: string[];
  promoHeadline: string;
  promoSubtext: string;
  promoHref: string;
}

const DEPARTMENT_CONFIGS: Record<string, DepartmentConfig> = {
  laptops: {
    slug: 'laptops',
    label: 'Laptops',
    headline: 'Laptops & Ultrabooks',
    subtitle:
      'Engineered for creators, developers, and everyday productivity with studio displays and all-day battery life.',
    baseQuery: 'laptop',
    subcategories: [
      'Ultrabooks',
      'Gaming Laptops',
      '2-in-1 Convertibles',
      'MacBooks',
      'Workstations',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Upgrade your mobile workstation with complimentary sleeve & USB-C hub.',
    promoHref: '/search?q=laptop',
  },
  mobiles: {
    slug: 'mobiles',
    label: 'Smartphones',
    headline: 'Flagship Smartphones',
    subtitle:
      'Pro-grade camera systems, ultra-bright OLED displays, and next-gen 5G performance built for life on the move.',
    baseQuery: '',
    algoliaCategory: 'Cell Phones',
    subcategories: [
      '5G Smartphones',
      'Unlocked Phones',
      'Pro Camera Phones',
      'iPhone',
      'Samsung Galaxy',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Bundle any flagship smartphone with a magnetic charger at checkout.',
    promoHref: '/category/mobiles',
  },
  audio: {
    slug: 'audio',
    label: 'Audio',
    headline: 'Studio Audio & Headphones',
    subtitle:
      'Active noise cancellation, lossless wireless sound, and precision-tuned acoustic engineering.',
    baseQuery: 'headphones',
    subcategories: [
      'Over-Ear Headphones',
      'Wireless Earbuds',
      'Bluetooth Speakers',
      'Home Theater Sound',
      'Studio Microphones',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Experience studio-grade clarity with free express delivery on all audio.',
    promoHref: '/search?q=headphones',
  },
  gaming: {
    slug: 'gaming',
    label: 'Gaming',
    headline: 'Pro Gaming Setup',
    subtitle:
      'Ultra-low latency wireless headsets, mechanical keyboards, high-DPI mice, and competitive displays.',
    baseQuery: 'gaming',
    subcategories: [
      'Gaming Headsets',
      'Mechanical Keyboards',
      'Gaming Mice',
      'Controllers',
      'Gaming Monitors',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Level up your battle station with pro-tier peripherals and RGB gear.',
    promoHref: '/search?q=gaming',
  },
  'smart-home': {
    slug: 'smart-home',
    label: 'Smart Home',
    headline: 'Connected Smart Home',
    subtitle:
      'Intelligent displays, streaming media sticks, smart lighting, and automated security for modern living.',
    baseQuery: 'smart',
    subcategories: [
      'Streaming Devices',
      'Smart Speakers',
      'Security Cameras',
      'Smart Lighting',
      'Wi-Fi & Routers',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Automate every room with voice-ready smart home essentials.',
    promoHref: '/search?q=smart',
  },
  wearables: {
    slug: 'wearables',
    label: 'Wearables',
    headline: 'Smartwatches & Wearables',
    subtitle:
      '24/7 health metrics, GPS fitness tracking, and seamless notifications right on your wrist.',
    baseQuery: 'watch',
    subcategories: [
      'Smartwatches',
      'Fitness Trackers',
      'Watch Bands',
      'Wireless Charging Docks',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Track every workout and milestone with all-week battery endurance.',
    promoHref: '/search?q=watch',
  },
  accessories: {
    slug: 'accessories',
    label: 'Accessories',
    headline: 'Tech Essentials & Accessories',
    subtitle:
      'GaN fast chargers, braided USB-C cables, magnetic desk stands, and protective travel sleeves.',
    baseQuery: 'cable',
    subcategories: [
      'GaN Chargers',
      'USB-C Cables',
      'Protective Cases',
      'Laptop Sleeves',
      'Desk Stands & Hubs',
    ],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Precision-crafted everyday carry and charging gear built to last.',
    promoHref: '/search?q=charger',
  },
};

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
      label: 'Top Rated',
      className: 'bg-[#4F46E5] text-white',
    };
  }
  return null;
}

function formatSlugTitle(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function CategoryPageContent({ slug }: { slug: string }) {
  const catalogRef = useRef<HTMLDivElement>(null);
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

  const normalizedSlug = slug.toLowerCase();
  const dept: DepartmentConfig = DEPARTMENT_CONFIGS[normalizedSlug] || {
    slug: normalizedSlug,
    label: formatSlugTitle(slug),
    headline: formatSlugTitle(slug),
    subtitle: `Explore our curated selection of ${formatSlugTitle(
      slug
    ).toLowerCase()} backed by a 1-Year Official Manufacturer Warranty.`,
    baseQuery: formatSlugTitle(slug),
    subcategories: ['Featured', 'Best Sellers', 'New Arrivals', 'Accessories'],
    promoHeadline: '35% off this Friday and get a special gift',
    promoSubtext:
      'Save across flagship electronics with complimentary express shipping over $99.',
    promoHref: '/search?q=deals',
  };

  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  const [selectedFacetCats, setSelectedFacetCats] = useState<string[]>([]);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [brandSearch, setBrandSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [freeShippingOnly, setFreeShippingOnly] = useState(false);

  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [hitsPerPage, setHitsPerPage] = useState<number>(12);
  const [page, setPage] = useState<number>(0);

  const [heroShowcase, setHeroShowcase] = useState<ProductHit[]>([]);
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [totalHits, setTotalHits] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [categoryFacets, setCategoryFacets] = useState<Record<string, number>>({});
  const [brandFacets, setBrandFacets] = useState<Record<string, number>>({});
  const [settledRequestKey, setSettledRequestKey] = useState<string>('');

  const [catOpen, setCatOpen] = useState(true);
  const [brandOpen, setBrandOpen] = useState(true);
  const [priceOpen, setPriceOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const currentRequestKey = JSON.stringify({
    baseQuery: dept.baseQuery,
    algoliaCategory: dept.algoliaCategory || '',
    selectedSubcategory,
    selectedFacetCats,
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

    async function loadCategory() {
      try {
        const effectiveQuery = selectedSubcategory
          ? `${dept.baseQuery} ${selectedSubcategory}`.trim()
          : dept.baseQuery;

        const facetFilters: (string | string[])[] = [];
        if (dept.algoliaCategory) {
          facetFilters.push(`categories:${dept.algoliaCategory}`);
        }
        if (selectedFacetCats.length > 0) {
          facetFilters.push(selectedFacetCats.map((c) => `categories:${c}`));
        }
        if (selectedBrands.length > 0) {
          facetFilters.push(selectedBrands.map((b) => `brand:${b}`));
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
              query: effectiveQuery,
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

        if (page === 0 && !selectedSubcategory && rawHits.length > 0) {
          setHeroShowcase(rawHits.slice(0, 2));
        }
      } catch (err) {
        console.error('Error loading category products:', err);
      } finally {
        if (!cancelled) {
          setSettledRequestKey(currentRequestKey);
        }
      }
    }

    loadCategory();
    return () => {
      cancelled = true;
    };
  }, [
    currentRequestKey,
    dept.baseQuery,
    dept.algoliaCategory,
    selectedSubcategory,
    selectedFacetCats,
    selectedBrands,
    freeShippingOnly,
    minPrice,
    maxPrice,
    hitsPerPage,
    page,
    sortBy,
  ]);

  const toggleFacetCat = (cat: string) => {
    setPage(0);
    setSelectedFacetCats((prev) =>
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
    setSelectedSubcategory('');
    setSelectedFacetCats([]);
    setSelectedBrands([]);
    setBrandSearch('');
    setMinPrice('');
    setMaxPrice('');
    setFreeShippingOnly(false);
    setPage(0);
  };

  const hasActiveFilters =
    selectedSubcategory !== '' ||
    selectedFacetCats.length > 0 ||
    selectedBrands.length > 0 ||
    freeShippingOnly ||
    minPrice.trim() !== '' ||
    maxPrice.trim() !== '';

  const filteredBrandEntries = Object.entries(brandFacets)
    .filter(([brand]) =>
      brand.toLowerCase().includes(brandSearch.trim().toLowerCase())
    )
    .slice(0, 12);

  const categoryEntries = Object.entries(categoryFacets).slice(0, 8);

  const renderFilterSections = (idPrefix: string) => (
    <div className="min-w-0 space-y-6">
      {/* Sub-Categories Filter */}
      <div className="min-w-0 border-b border-slate-200/80 pb-5">
        <button
          type="button"
          onClick={() => setCatOpen((prev) => !prev)}
          aria-expanded={catOpen}
          aria-controls={`${idPrefix}-cat-panel`}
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
          <fieldset id={`${idPrefix}-cat-panel`} className="mt-3 min-w-0 space-y-2">
            <legend className="sr-only">Filter by Subcategory</legend>
            {categoryEntries.length === 0 ? (
              <p className="text-xs text-[#4B5563]">No subcategories</p>
            ) : (
              categoryEntries.map(([cat]) => {
                const checkboxId = `${idPrefix}-cat-${cat.replace(/\s+/g, '-')}`;
                const checked = selectedFacetCats.includes(cat);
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
                      onChange={() => toggleFacetCat(cat)}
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
          aria-controls={`${idPrefix}-brand-panel`}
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
          <div id={`${idPrefix}-brand-panel`} className="mt-3 min-w-0 space-y-2.5">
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
                  placeholder="2500"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                />
              </div>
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

  const promoImageProduct = heroShowcase[0] || hits[0];

  return (
    <div className="bg-white">
      {/* 1. Editorial Category Hero Banner (Inline CTA buttons on all screen widths) */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#F5F6FA] via-[#EEF0F8] to-[#E5E8F6] px-5 py-8 sm:px-10 sm:py-12 lg:px-12 lg:py-14">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-6">
              <nav
                aria-label="Breadcrumb"
                className="mb-3 flex items-center gap-2 text-xs text-[#4B5563]"
              >
                <Link
                  href="/"
                  className="cursor-pointer font-semibold text-[#111827] hover:text-[#4F46E5]"
                >
                  Home
                </Link>
                <span>/</span>
                <span className="font-semibold text-[#4F46E5]">
                  {dept.label}
                </span>
              </nav>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#4F46E5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Department Collection</span>
              </span>

              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#111827] sm:text-4xl xl:text-5xl sm:leading-[1.12]">
                {dept.headline}
              </h1>

              <p className="mt-3 max-w-lg text-sm sm:text-base leading-relaxed text-[#4B5563]">
                {dept.subtitle}
              </p>

              {/* Always-Inline CTA Row (Shop Featured + View Full Catalog) */}
              <div className="mt-6 flex flex-row items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() =>
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#4338CA] transition sm:px-5 sm:py-3 sm:text-sm"
                >
                  <span>Shop Featured</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                </button>
                <Link
                  href="/search"
                  className="inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5] transition !no-underline sm:px-5 sm:py-3 sm:text-sm"
                >
                  View Full Catalog
                </Link>
              </div>
            </div>

            {/* Right Visual Showcase Cards */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                {heroShowcase.length > 0 ? (
                  heroShowcase.map((item) => (
                    <Link
                      key={item.objectID}
                      href={`/product/${encodeURIComponent(item.objectID)}`}
                      className="group flex cursor-pointer flex-col items-center justify-between rounded-2xl border border-white/80 bg-white/90 p-4 sm:p-5 shadow-sm backdrop-blur hover:border-[#4F46E5]/40 transition !no-underline"
                    >
                      <div className="flex h-36 sm:h-40 w-full items-center justify-center p-2">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={decodeHtml(item.name)}
                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-300"
                          />
                        )}
                      </div>
                      <div className="mt-3 w-full text-left">
                        <span className="block truncate text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                          {item.brand || dept.label}
                        </span>
                        <p className="line-clamp-1 text-xs font-bold text-[#111827]">
                          {decodeHtml(item.name)}
                        </p>
                        <span className="text-sm font-extrabold text-[#111827]">
                          ${Number(item.price || 0).toFixed(2)}
                        </span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <>
                    <div className="h-52 animate-pulse rounded-2xl bg-white/70" />
                    <div className="hidden sm:block h-52 animate-pulse rounded-2xl bg-white/70" />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Quick Subcategory Filter Pills */}
      <section
        aria-label="Subcategory filters"
        className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8"
      >
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => {
              setSelectedSubcategory('');
              setPage(0);
            }}
            className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
              selectedSubcategory === ''
                ? 'bg-[#4F46E5] text-white shadow-2xs'
                : 'border border-slate-200 bg-[#F5F6FA] text-[#111827] hover:border-[#4F46E5] hover:bg-white'
            }`}
          >
            All {dept.label}
          </button>

          {dept.subcategories.map((sub) => {
            const isActive = selectedSubcategory === sub;
            return (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setSelectedSubcategory(isActive ? '' : sub);
                  setPage(0);
                }}
                className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
                  isActive
                    ? 'bg-[#4F46E5] text-white shadow-2xs'
                    : 'border border-slate-200 bg-white text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5]'
                }`}
              >
                {sub}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Main 2-Column Category Catalog */}
      <div
        ref={catalogRef}
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT SIDEBAR: Faceted Filters (Widens to 4 cols when AI panel is open so labels never cut off) */}
          <aside
            aria-label="Category filters"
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

              {renderFilterSections('cat-desktop')}
            </div>
          </aside>

          {/* RIGHT CONTENT AREA: Toolbar, Responsive Product Grid & Pagination */}
          <div
            className={`min-w-0 ${
              isChatOpen ? 'lg:col-span-8' : 'lg:col-span-9'
            }`}
          >
            {/* Top Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#111827] hover:border-[#4F46E5] lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>Filters</span>
                </button>

                <p
                  aria-live="polite"
                  className="text-xs sm:text-sm font-medium text-[#4B5563]"
                >
                  {loading
                    ? `Loading ${dept.label}...`
                    : `Displaying ${hits.length} of ${totalHits.toLocaleString()} ${dept.label}`}
                </p>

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

              {/* Sort By + Hits Per Page Dropdown (12, 24, 36) */}
              <div className="flex items-center gap-2 ml-auto">
                <div>
                  <label htmlFor="cat-sort-select" className="sr-only">
                    Sort products by
                  </label>
                  <select
                    id="cat-sort-select"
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
                  <label htmlFor="cat-hits-per-page" className="sr-only">
                    Products per page
                  </label>
                  <select
                    id="cat-hits-per-page"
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
                  No items matched those filters
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#4B5563]">
                  Reset your active filters to view all {dept.label}.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-5 inline-flex cursor-pointer items-center rounded-xl bg-[#4F46E5] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4338CA] transition"
                >
                  Reset Filters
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
                      'Official manufacturer hardware with 1-year warranty and fast express delivery.'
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
                aria-label="Category pagination"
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

      {/* 4. Full-Width Split Promotional Banner Below Pagination */}
      <section
        aria-label="Limited promotional offer"
        className="mx-auto max-w-7xl px-4 pt-10 pb-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-slate-200/80 shadow-sm md:grid-cols-12">
          <div className="relative flex min-h-[220px] sm:min-h-[240px] items-center justify-center bg-gradient-to-br from-[#F5F6FA] via-[#EEF0F8] to-[#E0E7FF] p-8 md:col-span-5">
            {promoImageProduct?.image ? (
              <img
                src={promoImageProduct.image}
                alt={decodeHtml(promoImageProduct.name)}
                className="max-h-44 sm:max-h-48 w-auto object-contain drop-shadow-md transition duration-500 hover:scale-105"
              />
            ) : (
              <div className="h-44 w-44 rounded-2xl bg-white/80" />
            )}
          </div>

          <div className="flex flex-col justify-center bg-[#0F172A] px-6 py-9 text-white sm:px-12 md:col-span-7">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-300">
              LIMITED OFFER
            </span>
            <h2 className="mt-2.5 max-w-md text-xl font-extrabold leading-tight text-white sm:text-3xl">
              {dept.promoHeadline}
            </h2>
            <p className="mt-2.5 max-w-md text-xs sm:text-sm text-slate-300">
              {dept.promoSubtext}
            </p>
            <div className="mt-6">
              <Link
                href={dept.promoHref}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-[#111827] hover:bg-[#4F46E5] hover:text-white transition !no-underline"
              >
                <span>Grab it now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter category products"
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

            {renderFilterSections('cat-mobile')}

            <div className="mt-6 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full cursor-pointer rounded-xl bg-[#4F46E5] py-3 text-sm font-bold text-white hover:bg-[#4338CA]"
              >
                Show {totalHits.toLocaleString()} {dept.label}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoryWrapper() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug || 'laptops';
  return <CategoryPageContent key={slug} slug={slug} />;
}

export default function CategoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-3xl bg-[#F5F6FA]" />
        </div>
      }
    >
      <CategoryWrapper />
    </Suspense>
  );
}