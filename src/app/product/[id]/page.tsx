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
  ChevronRight,
  MapPin,
  CreditCard,
  Loader2,
} from 'lucide-react';
import { searchClient, ALGOLIA_INDEX_NAME, ProductHit } from '@/lib/algolia';
import { useChat } from '@/context/ChatContext';
import { useCart } from '@/context/CartContext';
import ProductPromptSuggestions from '@/components/agent/ProductPromptSuggestions';

interface ExtendedProductHit extends ProductHit {
  rating_count?: number;
  rating_breakdown?: Partial<Record<'1' | '2' | '3' | '4' | '5', number>>;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function ProductDetailsContent({ objectID }: { objectID: string }) {
  const router = useRouter();
  const { isChatOpen } = useChat();
  const cartContext = useCart() as unknown as {
    items?: Array<{
      product?: ProductHit;
      objectID?: string;
      name?: string;
      price?: number;
      image?: string;
      quantity?: number;
    }>;
    addToCart: (product: ProductHit, quantity?: number) => void;
    updateQuantity?: (objectID: string, quantity: number) => void;
    removeFromCart?: (objectID: string) => void;
  };

  const [product, setProduct] = useState<ExtendedProductHit | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductHit[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [preCartQty, setPreCartQty] = useState(1);
  const [descOpen, setDescOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [buyingNow, setBuyingNow] = useState(false);

  // Interactive User Rating State
  const [hoveredStar, setHoveredStar] = useState<number>(0);
  const [userRatedStar, setUserRatedStar] = useState<number | null>(null);
  const [submittingRating, setSubmittingRating] = useState<boolean>(false);
  const [ratingMessage, setRatingMessage] = useState<string>('');

  const getItemQuantity = (id: string): number => {
    if (!Array.isArray(cartContext.items)) return 0;
    const found = cartContext.items.find(
      (item) => item.objectID === id || item.product?.objectID === id
    );
    return found?.quantity || 0;
  };

  useEffect(() => {
    if (!objectID) return;

    let isCancelled = false;

    async function fetchProductAndRelated() {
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

        const foundHit =
          (results[0] as { hits?: ExtendedProductHit[] })?.hits?.[0] || null;

        if (!isCancelled) {
          setProduct(foundHit);
        }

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

          if (!isCancelled) {
            setRelatedProducts(relHits);
          }
        }
      } catch (error) {
        console.error('Error loading product details:', error);
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchProductAndRelated();

    return () => {
      isCancelled = true;
    };
  }, [objectID]);

  const handleSubmitRating = async (star: number) => {
    if (!product || submittingRating) return;

    setSubmittingRating(true);
    setRatingMessage('');

    const prevRating =
      typeof product.rating === 'number' && product.rating > 0
        ? product.rating
        : 0;
    const prevCount =
      typeof product.rating_count === 'number' && product.rating_count > 0
        ? product.rating_count
        : prevRating > 0
          ? 1
          : 0;

    const currentBreakdown = {
      '1': Number(product.rating_breakdown?.['1'] || 0),
      '2': Number(product.rating_breakdown?.['2'] || 0),
      '3': Number(product.rating_breakdown?.['3'] || 0),
      '4': Number(product.rating_breakdown?.['4'] || 0),
      '5': Number(product.rating_breakdown?.['5'] || 0),
    };

    if (
      prevCount === 1 &&
      Object.values(currentBreakdown).every((v) => v === 0) &&
      prevRating > 0
    ) {
      const seedKey = String(
        Math.min(5, Math.max(1, Math.round(prevRating)))
      ) as '1' | '2' | '3' | '4' | '5';
      currentBreakdown[seedKey] = 1;
    }

    const starKey = String(star) as '1' | '2' | '3' | '4' | '5';
    currentBreakdown[starKey] += 1;

    const optimisticCount = prevCount + 1;
    const optimisticRating = Number(
      ((prevRating * prevCount + star) / optimisticCount).toFixed(1)
    );

    setUserRatedStar(star);
    setProduct({
      ...product,
      rating: optimisticRating,
      rating_count: optimisticCount,
      rating_breakdown: currentBreakdown,
    });

    try {
      const res = await fetch('/api/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ objectID: product.objectID, star }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setProduct((prev) =>
          prev
            ? {
                ...prev,
                rating: data.rating,
                rating_count: data.rating_count,
                rating_breakdown: data.rating_breakdown,
              }
            : prev
        );
        setRatingMessage(`Thanks! You rated this product ${star} out of 5.`);
      } else {
        setRatingMessage('Rating updated.');
      }
    } catch {
      setRatingMessage('Unable to sync rating right now.');
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    cartContext.addToCart(product, preCartQty);
  };

  const handleIncrementInCart = (currentQty: number) => {
    if (!product) return;
    if (typeof cartContext.updateQuantity === 'function') {
      cartContext.updateQuantity(product.objectID, currentQty + 1);
    } else {
      cartContext.addToCart(product, 1);
    }
  };

  const handleDecrementInCart = (currentQty: number) => {
    if (!product) return;
    if (currentQty <= 1) {
      if (typeof cartContext.removeFromCart === 'function') {
        cartContext.removeFromCart(product.objectID);
      } else if (typeof cartContext.updateQuantity === 'function') {
        cartContext.updateQuantity(product.objectID, 0);
      }
      setPreCartQty(1);
    } else if (typeof cartContext.updateQuantity === 'function') {
      cartContext.updateQuantity(product.objectID, currentQty - 1);
    }
  };

  const handleBuyNow = () => {
    if (!product || buyingNow) return;
    setBuyingNow(true);

    const existingQty = getItemQuantity(product.objectID);
    if (existingQty === 0) {
      cartContext.addToCart(product, preCartQty);
    }

    router.push('/checkout');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-[#F5F6FA]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-extrabold text-[#111827]">
          Product Not Found
        </h1>
        <p className="mt-2 text-sm text-[#4B5563]">
          We couldn&apos;t locate this item in our catalog.
        </p>
        <Link
          href="/search"
          className="mt-6 inline-flex cursor-pointer items-center rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white hover:bg-[#4338CA] transition !no-underline"
        >
          Back to Catalog
        </Link>
      </div>
    );
  }

  const primaryCategory = product.categories?.[0] || 'Electronics';
  const cleanName = decodeHtmlEntities(product.name);
  const cleanDescription = decodeHtmlEntities(
    product.description ||
      'Official manufacturer product with full warranty and fast nationwide shipping.'
  );

  const gallerySlides = product.image
    ? [
        { id: 0, src: product.image, label: 'Front view', imgClass: 'scale-100' },
        { id: 1, src: product.image, label: 'Detail view', imgClass: 'scale-110' },
        { id: 2, src: product.image, label: 'Studio view', imgClass: 'scale-95' },
        { id: 3, src: product.image, label: 'Angle view', imgClass: 'scale-105' },
      ]
    : [];

  const inCartQty = getItemQuantity(product.objectID);
  const isAlreadyInCart = inCartQty > 0;

  const numericRating =
    typeof product.rating === 'number' && product.rating > 0
      ? product.rating
      : 0;
  const totalReviews =
    typeof product.rating_count === 'number' && product.rating_count > 0
      ? product.rating_count
      : numericRating > 0
        ? 1
        : 0;
  const hasRating = numericRating > 0 && totalReviews > 0;

  const breakdownCounts = {
    5: Number(product.rating_breakdown?.['5'] || 0),
    4: Number(product.rating_breakdown?.['4'] || 0),
    3: Number(product.rating_breakdown?.['3'] || 0),
    2: Number(product.rating_breakdown?.['2'] || 0),
    1: Number(product.rating_breakdown?.['1'] || 0),
  };
  const sumBreakdown = Object.values(breakdownCounts).reduce((a, b) => a + b, 0);

  const starDistribution = ([5, 4, 3, 2, 1] as const).map((star) => {
    if (!hasRating) return { star, count: 0, pct: 0 };
    if (sumBreakdown > 0) {
      const count = breakdownCounts[star];
      return {
        star,
        count,
        pct: Math.round((count / sumBreakdown) * 100),
      };
    }
    const rounded = Math.min(5, Math.max(1, Math.round(numericRating)));
    return {
      star,
      count: star === rounded ? totalReviews : 0,
      pct: star === rounded ? 100 : 0,
    };
  });

  const activeStarDisplay =
    hoveredStar || userRatedStar || Math.round(numericRating);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back Link & Breadcrumbs */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#4F46E5] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to results</span>
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]"
          >
            <Link
              href="/"
              className="cursor-pointer font-medium text-[#111827] hover:text-[#4F46E5]"
            >
              Home
            </Link>
            <span>/</span>
            <Link
              href={`/search?category=${encodeURIComponent(primaryCategory)}`}
              className="cursor-pointer font-medium text-[#111827] hover:text-[#4F46E5]"
            >
              {primaryCategory}
            </Link>
            <span>/</span>
            <span className="line-clamp-1 max-w-md text-[#4B5563]">
              {cleanName}
            </span>
          </nav>
        </div>

        {/* Main 2-Column Product Hero */}
        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column: 4-Slide Vertical Thumbnail Gallery + Dynamic Rating & Reviews Card */}
          <div className="lg:col-span-6">
            <div className="flex flex-col-reverse gap-3.5 sm:flex-row sm:items-stretch">
              {gallerySlides.length > 0 && (
                <div
                  role="tablist"
                  aria-label="Product image gallery"
                  className="flex flex-row items-center justify-between gap-2.5 sm:w-20 sm:shrink-0 sm:flex-col"
                >
                  {gallerySlides.map((slide, index) => {
                    const isSelected = activeSlide === index;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-label={`${cleanName} - ${slide.label}`}
                        onClick={() => setActiveSlide(index)}
                        className={`flex h-16 w-16 sm:h-20 sm:w-20 cursor-pointer items-center justify-center overflow-hidden rounded-xl border bg-[#F5F6FA] p-2 transition ${
                          isSelected
                            ? 'border-2 border-[#4F46E5] ring-2 ring-[#4F46E5]/15'
                            : 'border-slate-200/90 opacity-75 hover:border-slate-300 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={slide.src}
                          alt=""
                          className={`max-h-full max-w-full object-contain transition-transform ${slide.imgClass}`}
                        />
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setActiveSlide((prev) => (prev + 1) % gallerySlides.length)
                    }
                    aria-label="Next product image"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-[#111827] shadow-2xs hover:border-[#4F46E5] hover:text-[#4F46E5] transition"
                  >
                    <ChevronDown
                      className="hidden h-4 w-4 sm:block"
                      aria-hidden="true"
                    />
                    <ChevronRight
                      className="h-4 w-4 sm:hidden"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}

              {/* Large Active Image Stage */}
              <div className="flex min-h-[360px] sm:min-h-[410px] flex-1 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-8">
                {gallerySlides.length > 0 ? (
                  <img
                    src={gallerySlides[activeSlide]?.src || product.image}
                    alt={cleanName}
                    className={`max-h-[340px] w-auto object-contain transition-transform duration-300 ${
                      gallerySlides[activeSlide]?.imgClass || 'scale-100'
                    }`}
                  />
                ) : (
                  <span className="text-sm text-[#4B5563]">
                    No Image Available
                  </span>
                )}
              </div>
            </div>

            {/* Dynamic Rating & Reviews Card */}
            <div className="mt-7 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#111827]">
                  Rating &amp; Reviews
                </h2>
                {hasRating && (
                  <span className="text-xs font-medium text-[#4B5563]">
                    {totalReviews} {totalReviews === 1 ? 'Rating' : 'Ratings'}
                  </span>
                )}
              </div>

              {!hasRating ? (
                <div className="mt-4 rounded-xl bg-[#F5F6FA] p-5 text-center">
                  <p className="text-sm font-bold text-[#111827]">
                    No ratings yet
                  </p>
                  <p className="mt-1 text-xs text-[#4B5563]">
                    Be the first one to rate this product using the stars below
                    the title!
                  </p>
                  <div className="mt-3 inline-flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleSubmitRating(star)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        className="cursor-pointer rounded p-1 text-slate-300 hover:text-[#F59E0B] transition"
                      >
                        <Star className="h-5 w-5 fill-current" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="shrink-0 sm:pr-4">
                    <div className="flex items-baseline gap-1">
                      <span className="text-5xl font-extrabold tracking-tight text-[#111827]">
                        {numericRating.toFixed(1)}
                      </span>
                      <span className="text-lg font-medium text-slate-400">
                        / 5
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#4B5563]">
                      ({totalReviews}{' '}
                      {totalReviews === 1
                        ? 'Customer Rating'
                        : 'Customer Ratings'}
                      )
                    </p>
                  </div>

                  <div className="flex-1 space-y-2">
                    {starDistribution.map((row) => (
                      <div
                        key={row.star}
                        className="flex items-center gap-2.5 text-xs"
                      >
                        <div className="flex w-8 shrink-0 items-center gap-1 font-bold text-[#111827]">
                          <Star
                            className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]"
                            aria-hidden="true"
                          />
                          <span>{row.star}</span>
                        </div>

                        <div
                          role="progressbar"
                          aria-valuenow={row.pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${row.star} star rating percentage`}
                          className="h-2 flex-1 overflow-hidden rounded-full bg-[#F5F6FA]"
                        >
                          <div
                            className="h-full rounded-full bg-[#111827] transition-all duration-300"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>

                        <span className="w-8 text-right text-[11px] font-medium text-[#4B5563]">
                          {row.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Info, Interactive Rating, Price, Cart/Buy Now Controls, Details, AI Suggestions */}
          <div className="lg:col-span-6">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#4F46E5]">
              {product.brand || primaryCategory}
            </span>

            <h1 className="mt-2 text-2xl font-extrabold leading-snug text-[#111827] sm:text-3xl">
              {cleanName}
            </h1>

            {/* Interactive User Star Rating Row */}
            <div className="mt-3">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="radiogroup"
                  aria-label="Rate this product"
                  onMouseLeave={() => setHoveredStar(0)}
                  className="inline-flex items-center gap-0.5"
                >
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= activeStarDisplay;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={userRatedStar === star}
                        aria-label={`Rate ${star} out of 5 stars`}
                        disabled={submittingRating}
                        onMouseEnter={() => setHoveredStar(star)}
                        onClick={() => handleSubmitRating(star)}
                        className="cursor-pointer rounded p-0.5 transition hover:scale-110 disabled:opacity-60"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            isFilled
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {hasRating ? (
                  <>
                    <span className="text-sm font-bold text-[#111827]">
                      {numericRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#4B5563]">
                      ({totalReviews}{' '}
                      {totalReviews === 1 ? 'rating' : 'ratings'} · Click a star
                      to rate)
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-medium text-[#4F46E5]">
                    Be the first one to rate this product
                  </span>
                )}
              </div>

              {ratingMessage && (
                <p
                  aria-live="polite"
                  className="mt-1 text-xs font-semibold text-emerald-700"
                >
                  {ratingMessage}
                </p>
              )}
            </div>

            {/* Condition & Warranty Badges */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF0F8] px-3 py-1 text-xs font-bold text-[#4F46E5]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Brand New
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#4B5563]">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[#4F46E5]"
                  aria-hidden="true"
                />
                1-year manufacturer warranty
              </span>
              {product.type && (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-[#4B5563]">
                  {product.type}
                </span>
              )}
            </div>

            {/* Price */}
            <div className="mt-6 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[#111827]">
                ${Number(product.price || 0).toFixed(2)}
              </span>
              {isAlreadyInCart && (
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  {inCartQty} in your cart
                </span>
              )}
            </div>

            {/* Quantity Stepper + Add to Cart / Go to Cart + Buy Now (Stripe Checkout) */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {/* Quantity Stepper synced with cart when in cart */}
              <div
                role="group"
                aria-label="Product quantity"
                className={`inline-flex items-center rounded-xl border ${
                  isAlreadyInCart
                    ? 'border-[#4F46E5] bg-[#EEF0F8]'
                    : 'border-slate-200 bg-[#F5F6FA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    isAlreadyInCart
                      ? handleDecrementInCart(inCartQty)
                      : setPreCartQty((q) => Math.max(1, q - 1))
                  }
                  className="cursor-pointer px-3.5 py-2.5 text-base font-bold text-[#111827] hover:text-[#4F46E5]"
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="min-w-10 text-center text-sm font-extrabold text-[#111827]">
                  {isAlreadyInCart ? inCartQty : preCartQty}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    isAlreadyInCart
                      ? handleIncrementInCart(inCartQty)
                      : setPreCartQty((q) => q + 1)
                  }
                  className="cursor-pointer px-3.5 py-2.5 text-base font-bold text-[#111827] hover:text-[#4F46E5]"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              {/* Primary Action: "Go to Cart" when already in cart, otherwise "Add to Cart" */}
              {isAlreadyInCart ? (
                <Link
                  href="/cart"
                  className="flex-1 min-w-[155px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#4F46E5] bg-white px-5 py-2.5 text-sm font-bold text-[#4F46E5] hover:bg-[#EEF0F8] transition !no-underline"
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  <span>Go to Cart</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 min-w-[155px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#4F46E5] bg-white px-5 py-2.5 text-sm font-bold text-[#4F46E5] hover:bg-[#EEF0F8] transition"
                >
                  <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  <span>Add to Cart</span>
                </button>
              )}

              {/* Direct Stripe Checkout CTA */}
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={buyingNow}
                className="flex-1 min-w-[155px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA] disabled:opacity-60 transition"
              >
                {buyingNow ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Redirecting...</span>
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    <span>Buy Now</span>
                  </>
                )}
              </button>
            </div>

            {/* Availability & Shipping Line */}
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[#4B5563]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <MapPin className="h-4 w-4" aria-hidden="true" />
                In stock &amp; ready to ship
              </span>
              {product.free_shipping && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#4F46E5]">
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  Eligible for Free Express Shipping
                </span>
              )}
            </div>

            {/* Collapsible Description Section */}
            <div className="mt-7 border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={() => setDescOpen((prev) => !prev)}
                aria-expanded={descOpen}
                className="flex w-full cursor-pointer items-center justify-between text-left"
              >
                <h2 className="text-base font-extrabold text-[#111827]">
                  Product Details
                </h2>
                {descOpen ? (
                  <ChevronUp
                    className="h-4 w-4 text-[#111827]"
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronDown
                    className="h-4 w-4 text-[#111827]"
                    aria-hidden="true"
                  />
                )}
              </button>
              {descOpen && (
                <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                  {cleanDescription}
                </p>
              )}
            </div>

            {/* VoltEdge AI Product Advisor Prompts */}
            <ProductPromptSuggestions product={product} />
          </div>
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 border-t border-slate-200 pt-12">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
                You May Also Like
              </h2>
              <Link
                href={`/search?category=${encodeURIComponent(primaryCategory)}`}
                className="cursor-pointer text-xs font-bold text-[#4F46E5] hover:underline"
              >
                See More in {primaryCategory} →
              </Link>
            </div>

            <div
              className={`mt-6 grid gap-4 sm:gap-6 ${
                isChatOpen ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {relatedProducts.map((item) => {
                const relQty = getItemQuantity(item.objectID);
                const relName = decodeHtmlEntities(item.name);
                return (
                  <div
                    key={item.objectID}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-2xs hover:border-[#4F46E5]/50 hover:shadow-md transition"
                  >
                    <div>
                      <Link
                        href={`/product/${encodeURIComponent(item.objectID)}`}
                        className="flex h-36 sm:h-44 cursor-pointer items-center justify-center rounded-xl bg-[#F5F6FA] p-3"
                      >
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={relName}
                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">
                            No Image
                          </span>
                        )}
                      </Link>

                      <span className="mt-3 block text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                        {item.brand || primaryCategory}
                      </span>

                      <Link
                        href={`/product/${encodeURIComponent(item.objectID)}`}
                        className="mt-1 block cursor-pointer line-clamp-2 text-xs sm:text-sm font-bold text-[#111827] hover:text-[#4F46E5] !no-underline"
                      >
                        {relName}
                      </Link>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-sm sm:text-base font-extrabold text-[#111827]">
                        ${Number(item.price || 0).toFixed(2)}
                      </span>

                      {relQty > 0 ? (
                        <div className="inline-flex items-center rounded-lg border border-[#4F46E5] bg-[#EEF0F8] text-[#111827]">
                          <button
                            type="button"
                            onClick={() => {
                              if (relQty <= 1 && cartContext.removeFromCart) {
                                cartContext.removeFromCart(item.objectID);
                              } else if (cartContext.updateQuantity) {
                                cartContext.updateQuantity(
                                  item.objectID,
                                  relQty - 1
                                );
                              }
                            }}
                            aria-label={`Decrease quantity of ${relName}`}
                            className="cursor-pointer px-2 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white rounded-l-md transition"
                          >
                            −
                          </button>
                          <span className="min-w-6 text-center text-xs font-extrabold text-[#111827]">
                            {relQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => cartContext.addToCart(item, 1)}
                            aria-label={`Increase quantity of ${relName}`}
                            className="cursor-pointer px-2 py-1 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white rounded-r-md transition"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => cartContext.addToCart(item, 1)}
                          className="cursor-pointer rounded-lg bg-[#4F46E5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4338CA] transition"
                        >
                          Add to Cart
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function ProductDetailsWrapper() {
  const params = useParams<{ id: string }>();
  const objectID = decodeURIComponent(params.id || '');
  return <ProductDetailsContent key={objectID} objectID={objectID} />;
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-96 animate-pulse rounded-2xl bg-[#F5F6FA]" />
        </div>
      }
    >
      <ProductDetailsWrapper />
    </Suspense>
  );
}