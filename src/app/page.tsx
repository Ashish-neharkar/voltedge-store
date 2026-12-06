'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Star,
  ShieldCheck,
  Truck,
  RotateCcw,
  Layers,
  ShoppingCart,
} from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';
import { useCart } from '@/context/CartContext';

interface CategoryFacet {
  name: string;
  count: number;
}

export default function HomePage() {
  const [categories, setCategories] = useState<CategoryFacet[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<ProductHit[]>([]);
  const [promoProducts, setPromoProducts] = useState<ProductHit[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    async function loadAlgoliaHomeData() {
      try {
        const { results } = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: '',
              hitsPerPage: 6,
              facets: ['categories'],
              maxValuesPerFacet: 5,
            },
          ],
        });

        const firstResult = results[0] as {
          hits?: ProductHit[];
          facets?: { categories?: Record<string, number> };
        };

        if (firstResult?.facets?.categories) {
          const catList = Object.entries(firstResult.facets.categories).map(
            ([name, count]) => ({
              name,
              count,
            })
          );
          setCategories(catList);
        }

        const hits = firstResult?.hits || [];
        setFeaturedProducts(hits.slice(0, 4));
        setPromoProducts(hits.slice(4, 6).length === 2 ? hits.slice(4, 6) : hits.slice(0, 2));
      } catch (err) {
        console.error('Error loading Algolia homepage data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadAlgoliaHomeData();
  }, []);

  const bestSellerItem = promoProducts[0];
  const newArrivalItem = promoProducts[1] || promoProducts[0];

  return (
    <div className="bg-white">
      {/* Hero Banner */}
      <section className="bg-[#1C326B] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <span className="inline-block rounded bg-[#FFB63F] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
              Season Electronics Sale
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              Everyday Electronics Built for Performance.
            </h1>
            <p className="mt-4 !text-[16px] !text-slate-100">
              Shop top-rated laptops, smartphones, home theater audio, gaming consoles,
              and smart home devices with fast delivery and full manufacturer warranty.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-lg bg-[#FFB63F] px-6 py-3.5 !text-[18px] font-bold !text-[#1C326B] shadow-md hover:brightness-95 transition"
              >
                Shop All Products
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/search?q=deals"
                className="inline-flex items-center gap-2 rounded-lg border-2 border-white bg-transparent px-6 py-3 !text-[18px] font-semibold !text-white hover:bg-white hover:!text-[#1C326B] transition"
              >
                View Weekly Deals
              </Link>
            </div>
          </div>

          {/* Store Guarantees */}
          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-white/20 pt-8 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-[#FFB63F] shrink-0" />
              <span className="text-[16px] text-white">
                100% Genuine Products & Official Warranty
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Truck className="h-6 w-6 text-[#FFB63F] shrink-0" />
              <span className="text-[16px] text-white">
                Free Express Delivery on Orders Over $99
              </span>
            </div>
            <div className="flex items-center gap-3">
              <RotateCcw className="h-6 w-6 text-[#FFB63F] shrink-0" />
              <span className="text-[16px] text-white">
                Easy 30-Day Returns & Exchanges
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Shop by Category (Live from Algolia Facets) */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-2xl font-extrabold text-[#1C326B]">
            Shop by Category
          </h2>
          <p className="mt-1 !text-[16px] !text-[#4d4d4d]">
            Explore top electronics categories from our live catalog
          </p>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[...Array(5)].map((_, idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                href={`/search?category=${encodeURIComponent(cat.name)}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#1C326B] hover:shadow-md transition !no-underline"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-[#1C326B] group-hover:bg-[#1C326B] group-hover:text-[#FFB63F] transition">
                  <Layers className="h-6 w-6" />
                </div>
                <h3 className="mt-4 line-clamp-1 text-[18px] font-bold text-[#1C326B]">
                  {cat.name}
                </h3>
                <p className="mt-1 !text-[16px] !text-[#4d4d4d]">
                  {cat.count.toLocaleString()} Products
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 2. Featured Electronics (Live from Algolia Index) */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-[#1C326B]">
              Featured Electronics
            </h2>
            <p className="mt-1 !text-[16px] !text-[#4d4d4d]">
              Top-rated products available right now
            </p>
          </div>
          <Link
            href="/search"
            className="text-[18px] font-bold text-[#1C326B] hover:underline"
          >
            View All Products →
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {[...Array(4)].map((_, idx) => (
              <div
                key={idx}
                className="h-80 animate-pulse rounded-xl border border-slate-200 bg-slate-50"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {featuredProducts.map((item) => (
              <div
                key={item.objectID}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#1C326B] transition"
              >
                <div>
                  <Link
                    href={`/product/${encodeURIComponent(item.objectID)}`}
                    className="block !no-underline"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
                        {item.brand || 'Featured'}
                      </span>
                      {item.type && (
                        <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-[#1C326B]">
                          {item.type}
                        </span>
                      )}
                    </div>

                    {/* Product Image */}
                    <div className="my-4 flex h-40 items-center justify-center rounded-lg bg-white p-2">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-sm text-[#4d4d4d]">No Image</span>
                      )}
                    </div>

                    <h3 className="line-clamp-2 text-[17px] font-bold text-[#4d4d4d]">
                      {item.name}
                    </h3>
                  </Link>

                  {typeof item.rating === 'number' && item.rating > 0 && (
                    <div className="mt-2 flex items-center gap-1 text-sm text-[#4d4d4d]">
                      <Star className="h-4 w-4 fill-[#FFB63F] text-[#FFB63F]" />
                      <span className="font-bold text-[#4d4d4d]">{item.rating} / 5</span>
                    </div>
                  )}

                  <p className="mt-2 line-clamp-2 !text-[15px] !text-[#4d4d4d]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-xl font-extrabold text-[#1C326B]">
                    ${Number(item.price || 0).toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => addToCart(item, 1)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFB63F] px-4 py-2 text-[16px] font-bold text-[#1C326B] hover:brightness-95 transition"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Alternating 50/50 Showcase Section (Best Sellers & New Arrivals) */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {/* Row 1: Image Left | Text & CTA Right */}
          <div className="grid grid-cols-1 md:grid-cols-2">
            <div className="flex min-h-[320px] items-center justify-center bg-[#F4F5F7] p-10">
              {bestSellerItem?.image ? (
                <img
                  src={bestSellerItem.image}
                  alt={bestSellerItem.name}
                  className="max-h-64 w-auto object-contain mix-blend-multiply"
                />
              ) : (
                <div className="h-56 w-56 rounded-xl bg-slate-200" />
              )}
            </div>
            <div className="flex flex-col justify-center bg-white p-8 sm:p-12 lg:p-16">
              <h3 className="text-2xl font-extrabold text-[#1C326B] sm:text-3xl">
                Best Sellers
              </h3>
              <p className="mt-3 !text-[16px] !text-[#4d4d4d]">
                Our most popular electronics, trusted by thousands of shoppers.
                Discover the tech everyone is buying.
              </p>
              <div className="mt-6">
                <Link
                  href="/search?sort=best-sellers"
                  className="inline-flex items-center justify-center rounded-lg bg-[#FFB63F] px-6 py-3 !text-[18px] font-bold !text-[#1C326B] hover:brightness-95 transition"
                >
                  Shop Best Sellers
                </Link>
              </div>
            </div>
          </div>

          {/* Row 2: Text & CTA Left | Image Right */}
          <div className="grid grid-cols-1 border-t border-slate-200 md:grid-cols-2">
            <div className="order-2 md:order-1 flex flex-col justify-center bg-white p-8 sm:p-12 lg:p-16">
              <h3 className="text-2xl font-extrabold text-[#1C326B] sm:text-3xl">
                New Arrivals
              </h3>
              <p className="mt-3 !text-[16px] !text-[#4d4d4d]">
                Fresh tech just landed, be the first to explore our latest additions.
              </p>
              <div className="mt-6">
                <Link
                  href="/search?sort=new-arrivals"
                  className="inline-flex items-center justify-center rounded-lg bg-[#FFB63F] px-6 py-3 !text-[18px] font-bold !text-[#1C326B] hover:brightness-95 transition"
                >
                  Shop New Arrivals
                </Link>
              </div>
            </div>
            <div className="order-1 md:order-2 flex min-h-[320px] items-center justify-center bg-[#F4F5F7] p-10">
              {newArrivalItem?.image ? (
                <img
                  src={newArrivalItem.image}
                  alt={newArrivalItem.name}
                  className="max-h-64 w-auto object-contain mix-blend-multiply"
                />
              ) : (
                <div className="h-56 w-56 rounded-xl bg-slate-200" />
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}