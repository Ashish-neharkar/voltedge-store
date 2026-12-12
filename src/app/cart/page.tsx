'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ShoppingBag,
  Trash2,
  ArrowLeft,
  CreditCard,
  ShieldCheck,
  Truck,
  AlertCircle,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { ProductHit } from '@/lib/algolia';

interface NormalizedCartItem {
  objectID: string;
  name: string;
  price: number;
  image: string;
  brand: string;
  quantity: number;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function CartPageContent() {
  const searchParams = useSearchParams();
  const wasCanceled = searchParams.get('canceled') === 'true';

  const cartContext = useCart() as unknown as {
    items?: Array<{
      product?: ProductHit;
      objectID?: string;
      name?: string;
      price?: number;
      image?: string;
      brand?: string;
      quantity?: number;
    }>;
    updateQuantity?: (objectID: string, quantity: number) => void;
    removeFromCart?: (objectID: string) => void;
    clearCart?: () => void;
  };

  const normalizedItems: NormalizedCartItem[] = Array.isArray(cartContext.items)
    ? cartContext.items.map((raw) => {
        const p = raw.product;
        return {
          objectID: String(raw.objectID || p?.objectID || ''),
          name: decodeHtml(String(raw.name || p?.name || 'Product')),
          price: Number(raw.price ?? p?.price ?? 0),
          image: String(raw.image || p?.image || ''),
          brand: String(raw.brand || p?.brand || 'VoltEdge'),
          quantity: Number(raw.quantity || 1),
        };
      })
    : [];

  const subtotal = normalizedItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const qualifiesFreeShipping = subtotal >= 99 || subtotal === 0;
  const shippingCost = qualifiesFreeShipping ? 0 : 9.99;
  const totalAmount = subtotal + shippingCost;
  const remainingForFreeShip = Math.max(0, 99 - subtotal);

  const handleClearCart = () => {
    if (typeof cartContext.clearCart === 'function') {
      cartContext.clearCart();
    } else if (typeof cartContext.removeFromCart === 'function') {
      normalizedItems.forEach((item) =>
        cartContext.removeFromCart?.(item.objectID)
      );
    }
  };

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl font-extrabold text-[#111827] sm:text-3xl">
              Shopping Cart
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
              {normalizedItems.length}{' '}
              {normalizedItems.length === 1 ? 'item' : 'items'} ready for
              checkout
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {normalizedItems.length > 0 && (
              <button
                type="button"
                onClick={handleClearCart}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/70 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Cart</span>
              </button>
            )}

            <Link
              href="/search"
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs sm:text-sm font-bold text-[#4F46E5] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </div>

        {wasCanceled && (
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Your checkout was canceled. Your items are still saved in your
              cart below.
            </span>
          </div>
        )}

        {normalizedItems.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-slate-200/90 bg-[#F5F6FA] px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#4F46E5] shadow-2xs">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#111827]">
              Your cart is currently empty
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs sm:text-sm text-[#4B5563]">
              Explore our flagship laptops, wireless audio, smartphones, and
              everyday desk accessories.
            </p>
            <Link
              href="/search"
              className="mt-6 inline-flex cursor-pointer items-center rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white hover:bg-[#4338CA] transition !no-underline"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left Column: Cart Items */}
            <div className="space-y-4 lg:col-span-8">
              {/* Free Shipping Progress Banner */}
              <div className="rounded-2xl border border-slate-200/90 bg-[#EEF0F8] p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
                  <Truck className="h-4 w-4 text-[#4F46E5]" />
                  {qualifiesFreeShipping ? (
                    <span>
                      You&apos;ve unlocked{' '}
                      <span className="text-[#4F46E5]">
                        Free Express Shipping
                      </span>
                      !
                    </span>
                  ) : (
                    <span>
                      Add{' '}
                      <span className="text-[#4F46E5]">
                        ${remainingForFreeShip.toFixed(2)}
                      </span>{' '}
                      more to unlock Free Express Shipping
                    </span>
                  )}
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (subtotal / 99) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Items List */}
              {normalizedItems.map((item) => (
                <div
                  key={item.objectID}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 sm:flex-row sm:items-center sm:justify-between shadow-2xs"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Link
                      href={`/product/${encodeURIComponent(item.objectID)}`}
                      className="flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#F5F6FA] p-2"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <ShoppingBag className="h-6 w-6 text-slate-300" />
                      )}
                    </Link>

                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#4F46E5]">
                        {item.brand}
                      </span>
                      <Link
                        href={`/product/${encodeURIComponent(item.objectID)}`}
                        className="mt-0.5 block cursor-pointer line-clamp-2 text-sm font-bold text-[#111827] hover:text-[#4F46E5] !no-underline"
                      >
                        {item.name}
                      </Link>
                      <span className="mt-1 block text-xs font-semibold text-[#4B5563]">
                        ${item.price.toFixed(2)} each
                      </span>
                    </div>
                  </div>

                  {/* Quantity Controls & Line Subtotal */}
                  <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-[#F5F6FA]">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.quantity <= 1 && cartContext.removeFromCart) {
                            cartContext.removeFromCart(item.objectID);
                          } else if (cartContext.updateQuantity) {
                            cartContext.updateQuantity(
                              item.objectID,
                              item.quantity - 1
                            );
                          }
                        }}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="cursor-pointer px-3 py-1.5 text-sm font-bold text-[#111827] hover:text-[#4F46E5]"
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center text-xs font-extrabold text-[#111827]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          cartContext.updateQuantity?.(
                            item.objectID,
                            item.quantity + 1
                          )
                        }
                        aria-label={`Increase quantity of ${item.name}`}
                        className="cursor-pointer px-3 py-1.5 text-sm font-bold text-[#111827] hover:text-[#4F46E5]"
                      >
                        +
                      </button>
                    </div>

                    <span className="min-w-20 text-right text-sm font-extrabold text-[#111827]">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => cartContext.removeFromCart?.(item.objectID)}
                      aria-label={`Remove ${item.name}`}
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Column: Order Summary -> Custom /checkout Link */}
            <div className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-6">
                <h2 className="text-base font-extrabold text-[#111827]">
                  Order Summary
                </h2>

                <dl className="mt-5 space-y-3 text-xs sm:text-sm">
                  <div className="flex items-center justify-between text-[#4B5563]">
                    <dt>Subtotal</dt>
                    <dd className="font-bold text-[#111827]">
                      ${subtotal.toFixed(2)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between text-[#4B5563]">
                    <dt>Express Shipping</dt>
                    <dd className="font-bold text-emerald-700">
                      {shippingCost === 0
                        ? 'FREE'
                        : `$${shippingCost.toFixed(2)}`}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-[#111827]">
                    <dt>Total</dt>
                    <dd>${totalAmount.toFixed(2)}</dd>
                  </div>
                </dl>

                <Link
                  href="/checkout"
                  className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA] transition !no-underline"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Proceed to Checkout</span>
                </Link>

                <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
                  <span>256-bit SSL Encrypted Checkout</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-80 animate-pulse rounded-2xl bg-[#F5F6FA]" />
        </div>
      }
    >
      <CartPageContent />
    </Suspense>
  );
}