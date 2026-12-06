'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Star,
  ShieldCheck,
  Truck,
  Sparkles,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  Check,
  MapPin,
} from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';
import { useChat } from '@/context/ChatContext';
import { useCart } from '@/context/CartContext';

function buildProductPrompts(product: ProductHit): string[] {
  const category = product.type || product.categories?.[0] || 'product';
  return [
    `What are the key features and real-world pros of the ${product.name}?`,
    `Is the ${product.brand} ${category} good value at $${Number(product.price || 0).toFixed(2)}, or are there better alternatives?`,
    `What accessories or compatible gear go best with the ${product.name}?`,
  ];
}

function ProductDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const objectID = decodeURIComponent(params.id || '');

  const { askAgent, isChatOpen } = useChat();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<ProductHit | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductHit[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [descOpen, setDescOpen] = useState(true);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!objectID) return;

    async function fetchProductAndRelated() {
      setQuantity(1);
      setLoading(true);
      try {
        const { results } = await searchClient.search({
          requests: [
            {
              indexName: ALGOLIA_INDEX_NAME,
              query: '',
              filters: `objectID:"${objectID}"`,
              hitsPerPage: 1,
            },
          ],
        });

        const foundHit = (results[0] as { hits?: ProductHit[] })?.hits?.[0] || null;
        setProduct(foundHit);

        if (foundHit) {
          const primaryCat = foundHit.categories?.[0];
          const filterClause = primaryCat
            ? `categories:"${primaryCat}" AND NOT objectID:"${foundHit.objectID}"`
            : `NOT objectID:"${foundHit.objectID}"`;

          const relatedRes = await searchClient.search({
            requests: [
              {
                indexName: ALGOLIA_INDEX_NAME,
                query: foundHit.type || '',
                filters: filterClause,
                hitsPerPage: 4,
              },
            ],
          });

          const relHits =
            (relatedRes.results[0] as { hits?: ProductHit[] })?.hits || [];
          setRelatedProducts(relHits);
        }
      } catch (error) {
        console.error('Error loading product details from Algolia:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchProductAndRelated();
  }, [objectID]);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-[#1C326B]">
          Product Not Found
        </h1>
        <p className="mt-2 !text-[16px] !text-[#4d4d4d]">
          We couldn&apos;t locate this item in our catalog.
        </p>
        <Link
          href="/search"
          className="mt-6 inline-flex items-center rounded-lg bg-[#FFB63F] px-6 py-3 !text-[18px] font-bold !text-[#1C326B]"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const primaryCategory = product.categories?.[0] || 'Electronics';
  const aiPrompts = buildProductPrompts(product);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back Link & Breadcrumbs */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-[#1C326B] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to results</span>
          </button>

          <nav className="flex flex-wrap items-center gap-2 text-sm text-[#4d4d4d]">
            <Link href="/" className="!text-sm text-[#1C326B] hover:underline">
              Home
            </Link>
            <span>/</span>
            <Link
              href={`/search?category=${encodeURIComponent(primaryCategory)}`}
              className="!text-sm text-[#1C326B] hover:underline"
            >
              {primaryCategory}
            </Link>
            <span>/</span>
            <span className="line-clamp-1 max-w-md text-[#4d4d4d]">
              {product.name}
            </span>
          </nav>
        </div>

        {/* Main 2-Column Product Hero */}
        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column: Product Image Box */}
          <div className="lg:col-span-6">
            <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  className="max-h-[380px] w-auto object-contain"
                />
              ) : (
                <span className="text-[#4d4d4d]">No Image Available</span>
              )}
            </div>
          </div>

          {/* Right Column: Info, Price, Add to Cart, Description, AI Suggestions */}
          <div className="lg:col-span-6">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
              {product.brand || primaryCategory}
            </span>

            <h1 className="mt-2 text-2xl font-extrabold leading-snug text-[#1C326B] sm:text-3xl">
              {product.name}
            </h1>

            {/* Rating Row */}
            <div className="mt-3 flex items-center gap-2">
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(product.rating || 4)
                        ? 'fill-[#FFB63F] text-[#FFB63F]'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-bold text-[#4d4d4d]">
                {Number(product.rating || 4.5).toFixed(1)}
              </span>
              {product.popularity && (
                <span className="text-sm text-[#4d4d4d]">
                  ({product.popularity} popularity score)
                </span>
              )}
            </div>

            {/* Condition & Warranty Badges */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#1C326B]">
                <Sparkles className="h-3.5 w-3.5" />
                Brand New
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#4d4d4d]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1C326B]" />
                1-year manufacturer warranty
              </span>
              {product.type && (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#4d4d4d]">
                  {product.type}
                </span>
              )}
            </div>

            {/* Price */}
            <div className="mt-6">
              <span className="text-3xl font-extrabold text-[#1C326B]">
                ${Number(product.price || 0).toFixed(2)}
              </span>
            </div>

            {/* Quantity Stepper + Add to Cart Button */}
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-2.5 text-lg font-bold text-[#1C326B] hover:bg-slate-100"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="min-w-10 text-center text-[16px] font-bold text-[#4d4d4d]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3.5 py-2.5 text-lg font-bold text-[#1C326B] hover:bg-slate-100"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 min-w-[200px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#FFB63F] px-6 py-3 text-[18px] font-bold text-[#1C326B] shadow-sm hover:brightness-95 transition"
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-5 w-5" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-5 w-5" />
                    <span>Add to Cart</span>
                  </>
                )}
              </button>
            </div>

            {/* Availability & Shipping Line */}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-[#4d4d4d]">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <MapPin className="h-4 w-4" />
                In stock & ready to ship
              </span>
              {product.free_shipping && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C326B]">
                  <Truck className="h-4 w-4" />
                  Eligible for Free Express Shipping
                </span>
              )}
            </div>

            {/* Collapsible Description Section */}
            <div className="mt-7 border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={() => setDescOpen((prev) => !prev)}
                className="flex w-full items-center justify-between text-left"
              >
                <h2 className="text-lg font-extrabold text-[#1C326B]">
                  Description
                </h2>
                {descOpen ? (
                  <ChevronUp className="h-5 w-5 text-[#1C326B]" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-[#1C326B]" />
                )}
              </button>
              {descOpen && (
                <p className="mt-3 !text-[16px] !text-[#4d4d4d]">
                  {product.description ||
                    'Official manufacturer product with full warranty and fast nationwide shipping.'}
                </p>
              )}
            </div>

            {/* AI Suggestions Card */}
            <div className="mt-7 border-t border-slate-200 pt-6">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#1C326B]" />
                <h3 className="text-base font-extrabold text-[#1C326B]">
                  AI Suggestions
                </h3>
              </div>

              <div className="mt-3 space-y-2.5">
                {aiPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      askAgent(
                        `Regarding "${product.name}" (Brand: ${product.brand}, Price: $${Number(
                          product.price || 0
                        ).toFixed(2)}): ${prompt}`
                      )
                    }
                    className="block w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-left text-[15px] text-[#4d4d4d] hover:border-[#1C326B] hover:text-[#1C326B] transition"
                  >
                    {prompt}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    askAgent(
                      `I am viewing "${product.name}" ($${Number(
                        product.price || 0
                      ).toFixed(2)}). Can you tell me more about it and help me decide?`
                    )
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#1C326B] bg-slate-50 px-4 py-2.5 text-[16px] font-bold text-[#1C326B] hover:bg-[#1C326B] hover:text-white transition"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Ask anything about this product</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-slate-200 pt-12">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold text-[#1C326B]">
                Related Products
              </h2>
              <Link
                href={`/search?category=${encodeURIComponent(primaryCategory)}`}
                className="text-[18px] font-bold text-[#1C326B] hover:underline"
              >
                See More in {primaryCategory} →
              </Link>
            </div>

            <div
              className={`mt-6 grid gap-6 ${
                isChatOpen
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {relatedProducts.map((item) => (
                <div
                  key={item.objectID}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#1C326B] transition"
                >
                  <Link
                    href={`/product/${encodeURIComponent(item.objectID)}`}
                    className="block !no-underline"
                  >
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
                      {item.brand || primaryCategory}
                    </span>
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
                    <h3 className="line-clamp-2 text-[17px] font-bold text-[#4d4d4d] hover:text-[#1C326B]">
                      {item.name}
                    </h3>
                  </Link>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-lg font-extrabold text-[#1C326B]">
                      ${Number(item.price || 0).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(item, 1)}
                      className="rounded-lg bg-[#FFB63F] px-3.5 py-1.5 text-[15px] font-bold text-[#1C326B] hover:brightness-95 transition"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}