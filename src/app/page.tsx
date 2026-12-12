'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Star,
  ShoppingCart,
  ShoppingBag,
} from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';
import { useCart } from '@/context/CartContext';

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

const SHOP_CATEGORIES = [
  { label: 'Laptops', slug: 'laptops', query: 'laptop', category: '' },
  { label: 'Smartphones', slug: 'mobiles', query: '', category: 'Cell Phones' },
  { label: 'Audio', slug: 'audio', query: 'headphones', category: '' },
  { label: 'Gaming Setup', slug: 'gaming', query: 'gaming', category: '' },
  { label: 'Wearables', slug: 'wearables', query: 'watch', category: '' },
  { label: 'Accessories', slug: 'accessories', query: 'cable', category: '' },
];

const BENTO_TOP_ROW = [
  {
    title: 'Make it yours.',
    subtitle: 'Premium protective cases & skins.',
    href: '/search?q=case',
    image: '/images/bento/iphone-case.webp',
  },
  {
    title: 'Power, simplified.',
    subtitle: 'High-speed GaN multi-device charging.',
    href: '/search?q=charger',
    image: '/images/bento/charger.webp',
  },
];

const BENTO_BOTTOM_ROW = [
  {
    title: 'Stay connected.',
    subtitle: 'Braided high-speed cables & hubs.',
    href: '/search?q=cable',
    image: '/images/bento/usb-cable.webp',
  },
  {
    title: 'Snap into place.',
    subtitle: 'Seamless magnetic desk stands.',
    href: '/search?q=stand',
    image: '/images/bento/magsafe.webp',
  },
  {
    title: 'Go, protected.',
    subtitle: 'Travel-ready sleeves & carry gear.',
    href: '/search?q=sleeve',
    image: '/images/bento/backpack.webp',
  },
];

const INTERACTIVE_COLLECTIONS = [
  {
    title: 'Tech Essentials',
    subtitle: 'Upgrade Your World',
    href: '/category/accessories',
    bgClass: 'bg-gradient-to-br from-[#EEF0F8] to-[#E0E7FF]',
  },
  {
    title: 'Audio Studio',
    subtitle: 'Pure Sound',
    href: '/category/audio',
    bgClass: 'bg-gradient-to-br from-[#F3E8FF] to-[#EDE9FE]',
  },
  {
    title: 'Smart Living',
    subtitle: 'Connected Home',
    href: '/category/smart-home',
    bgClass: 'bg-gradient-to-br from-[#FEF3C7]/60 to-[#F5F6FA]',
  },
  {
    title: 'Pro Gaming',
    subtitle: 'Level Up',
    href: '/category/gaming',
    bgClass: 'bg-gradient-to-br from-[#E0F2FE] to-[#F5F6FA]',
  },
];

const CUSTOMER_REVIEWS = [
  {
    quote:
      'Fastest shipping I have experienced for studio headphones. The build quality and packaging exceeded every expectation.',
    author: 'Charlie Hartman',
    role: 'Verified Buyer',
  },
  {
    quote:
      'The magnetic charging dock and USB-C hub completely cleaned up my desk setup. Everything works straight out of the box.',
    author: 'Chris Looker',
    role: 'Verified Buyer',
  },
  {
    quote:
      'Great prices on flagship electronics and super helpful product recommendations before I placed my order.',
    author: 'Priya Sharma',
    role: 'Verified Buyer',
  },
];

export default function HomePage() {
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

  const [bestSellers, setBestSellers] = useState<ProductHit[]>([]);
  const [heroProducts, setHeroProducts] = useState<ProductHit[]>([]);
  const [collectionThumbs, setCollectionThumbs] = useState<ProductHit[]>([]);
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>(
    {}
  );
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    let cancelled = false;

    async function loadHomepageCatalog() {
      try {
        const { results } = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: '',
              hitsPerPage: 12,
            },
            ...SHOP_CATEGORIES.map((cat) => ({
              indexName: ALGOLIA_INDEX_NAME,
              query: cat.query,
              ...(cat.category
                ? { facetFilters: [`categories:${cat.category}`] }
                : {}),
              hitsPerPage: 1,
            })),
          ],
        });

        const mainHits = (results[0] as { hits?: ProductHit[] })?.hits || [];
        const catImageMap: Record<string, string> = {};

        SHOP_CATEGORIES.forEach((cat, idx) => {
          const hit = (results[idx + 1] as { hits?: ProductHit[] })?.hits?.[0];
          if (hit?.image) {
            catImageMap[cat.slug] = hit.image;
          }
        });

        if (!cancelled) {
          setHeroProducts(mainHits.slice(0, 2));
          setBestSellers(mainHits.slice(0, 4));
          setCollectionThumbs(mainHits.slice(4, 8));
          setCategoryImages(catImageMap);
        }
      } catch (err) {
        console.error('Failed to load homepage products:', err);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadHomepageCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="bg-white">
      {/* 1. Split Hero Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#F5F6FA] via-[#EEF0F8] to-[#E5E8F6] px-6 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-6">
              <span className="inline-block rounded-full bg-[#4F46E5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                New Season Collection
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-5xl sm:leading-[1.12]">
                Upgrade Your Everyday. Engineered for Performance.
              </h1>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-[#4B5563]">
                Discover cutting-edge laptops, flagship smartphones, and studio
                audio gear curated for work, play, and everything between.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/search"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA] transition !no-underline"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/search?q=deals"
                  className="inline-flex cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5] transition !no-underline"
                >
                  Explore Deals
                </Link>
              </div>
            </div>

            {/* Right Visual Showcase */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-4">
                {heroProducts.length > 0 ? (
                  heroProducts.map((item) => (
                    <Link
                      key={item.objectID}
                      href={`/product/${encodeURIComponent(item.objectID)}`}
                      className="group flex cursor-pointer flex-col items-center justify-between rounded-2xl border border-white/80 bg-white/90 p-5 shadow-sm backdrop-blur hover:border-[#4F46E5]/40 transition !no-underline"
                    >
                      <div className="flex h-40 w-full items-center justify-center p-2">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={decodeHtml(item.name)}
                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-300"
                          />
                        )}
                      </div>
                      <div className="mt-3 w-full text-left">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                          {item.brand || 'Featured'}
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
                    <div className="h-56 animate-pulse rounded-2xl bg-white/70" />
                    <div className="h-56 animate-pulse rounded-2xl bg-white/70" />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
            Shop by Category
          </h2>
          <Link
            href="/search"
            className="cursor-pointer text-xs font-bold text-[#4F46E5] hover:underline"
          >
            All Categories →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
          {SHOP_CATEGORIES.map((cat) => {
            const imgSrc = categoryImages[cat.slug];
            return (
              <Link
                key={cat.slug}
                href={`/category/${cat.slug}`}
                className="group flex cursor-pointer flex-col items-center rounded-2xl border border-slate-100 bg-[#F5F6FA] p-4 text-center hover:border-[#4F46E5]/40 hover:bg-white hover:shadow-md transition !no-underline"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white p-2 shadow-2xs group-hover:scale-105 transition">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={cat.label}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : (
                    <ShoppingBag className="h-6 w-6 text-slate-300" />
                  )}
                </div>
                <span className="mt-3 text-xs font-bold text-[#111827] group-hover:text-[#4F46E5]">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. "Essential Gear. Built to Perform." 5-Card Bento Grid */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4F46E5]">
            Daily Tech Essentials
          </span>
          <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
            Essential Gear. Built to Perform.
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#4B5563]">
            Precision-crafted accessories and gear to upgrade your everyday
            workflow.
          </p>
        </div>

        {/* Top 2 Large Cards */}
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {BENTO_TOP_ROW.map((card, idx) => (
            <Link
              key={card.title}
              href={card.href}
              className="group relative flex h-72 sm:h-80 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-[#D8DCE3] p-6 text-white shadow-2xs hover:shadow-lg transition !no-underline"
            >
              <div className="pointer-events-none absolute inset-x-0 top-6 bottom-16 flex items-center justify-center px-8 py-3">
                <img
                  src={card.image}
                  alt={card.title}
                  className="max-h-full max-w-full rounded-xl object-contain drop-shadow-md group-hover:scale-105 transition duration-500"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

              <span className="relative z-10 text-[11px] font-bold tracking-wider text-slate-700/80">
                0{idx + 1}
              </span>

              <div className="relative z-10 flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-white">
                    {card.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-200">
                    {card.subtitle}
                  </p>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-xs group-hover:bg-[#4F46E5] transition">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Bottom 3 Cards */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENTO_BOTTOM_ROW.map((card, idx) => (
            <Link
              key={card.title}
              href={card.href}
              className="group relative flex h-64 sm:h-72 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-[#D8DCE3] p-5 text-white shadow-2xs hover:shadow-lg transition !no-underline"
            >
              <div className="pointer-events-none absolute inset-x-0 top-5 bottom-16 flex items-center justify-center px-6 py-2.5">
                <img
                  src={card.image}
                  alt={card.title}
                  className="max-h-full max-w-full rounded-xl object-contain drop-shadow-md group-hover:scale-105 transition duration-500"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

              <span className="relative z-10 text-[11px] font-bold tracking-wider text-slate-700/80">
                0{idx + 3}
              </span>

              <div className="relative z-10 flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    {card.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-200">
                    {card.subtitle}
                  </p>
                </div>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-xs group-hover:bg-[#4F46E5] transition">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Explore Our Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
            Explore Our Best Sellers
          </h2>
          <Link
            href="/search"
            className="cursor-pointer text-xs font-bold text-[#4F46E5] hover:underline"
          >
            View all →
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-72 animate-pulse rounded-2xl bg-[#F5F6FA]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {bestSellers.map((product) => {
              const cartQty = getItemQuantity(product.objectID);
              const cleanName = decodeHtml(product.name);
              const productHref = `/product/${encodeURIComponent(
                product.objectID
              )}`;

              return (
                <div
                  key={product.objectID}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-2xs hover:border-[#4F46E5]/50 hover:shadow-md transition"
                >
                  <div>
                    <div className="relative flex h-36 sm:h-44 items-center justify-center rounded-xl bg-[#F5F6FA] p-3">
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-[#4F46E5] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        New
                      </span>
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

                    <Link
                      href={productHref}
                      className="mt-3 block cursor-pointer line-clamp-2 text-xs sm:text-sm font-bold text-[#111827] hover:text-[#4F46E5] !no-underline"
                    >
                      {cleanName}
                    </Link>

                    <div className="mt-1.5 flex items-center gap-1">
                      <div className="flex items-center text-[#F59E0B]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3 w-3 ${
                              star <= Math.round(product.rating || 4)
                                ? 'fill-current'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#4B5563]">
                        (
                        {product.popularity
                          ? Math.min(999, product.popularity)
                          : 128}
                        )
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between pt-2">
                    <span className="text-sm sm:text-base font-extrabold text-[#111827]">
                      ${Number(product.price || 0).toFixed(2)}
                    </span>

                    {cartQty > 0 ? (
                      <div
                        role="group"
                        aria-label={`Quantity in cart for ${cleanName}`}
                        className="inline-flex items-center rounded-lg border border-[#4F46E5] bg-[#EEF0F8] text-[#111827]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleDecreaseQty(product.objectID, cartQty)
                          }
                          aria-label={`Decrease quantity of ${cleanName}`}
                          className="cursor-pointer px-2 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white rounded-l-md transition"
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
                          className="cursor-pointer px-2 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white rounded-r-md transition"
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleIncreaseQty(product, 0)}
                        aria-label={`Add ${cleanName} to cart`}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-[#F5F6FA] text-[#111827] hover:border-[#4F46E5] hover:bg-[#4F46E5] hover:text-white transition"
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Interactive Collections Row */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
            Interactive Collections
          </h2>
          <Link
            href="/search"
            className="cursor-pointer text-xs font-bold text-[#4F46E5] hover:underline"
          >
            View All →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INTERACTIVE_COLLECTIONS.map((col, idx) => {
            const previewProduct = collectionThumbs[idx] || bestSellers[idx];
            return (
              <Link
                key={col.title}
                href={col.href}
                className={`group relative flex h-44 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl ${col.bgClass} p-5 border border-slate-200/60 hover:border-[#4F46E5]/40 hover:shadow-md transition !no-underline`}
              >
                <div>
                  <h3 className="text-base font-extrabold text-[#111827]">
                    {col.title}
                  </h3>
                  <p className="text-xs font-medium text-[#4B5563]">
                    {col.subtitle}
                  </p>
                </div>

                {previewProduct?.image && (
                  <img
                    src={previewProduct.image}
                    alt={col.title}
                    className="h-20 w-24 self-center rounded-xl bg-white/90 p-2 object-contain shadow-2xs group-hover:scale-105 transition duration-300"
                  />
                )}

                <span className="absolute bottom-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#111827] shadow-sm group-hover:bg-[#4F46E5] group-hover:text-white transition">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 6. What Our Customers Say */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
            What Our Customers Say
          </h2>
          <Link
            href="/about"
            className="cursor-pointer text-xs font-bold text-[#4F46E5] hover:underline"
          >
            View all →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CUSTOMER_REVIEWS.map((review) => (
            <div
              key={review.author}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-center gap-0.5 text-[#F59E0B]">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                  &ldquo;{review.quote}&rdquo;
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <span className="block text-xs font-extrabold text-[#111827]">
                  {review.author}
                </span>
                <span className="text-[11px] text-slate-400">{review.role}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}