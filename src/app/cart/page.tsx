'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Trash2,
  ShoppingBag,
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  Truck,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';

export default function CartPage() {
  const { items, subtotal, totalCount, updateQuantity, removeFromCart, clearCart } =
    useCart();
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  const FREE_SHIPPING_THRESHOLD = 99;
  const shippingCost = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 9.99;
  const estimatedTax = subtotal * 0.08;
  const orderTotal = subtotal + shippingCost + estimatedTax;
  const amountRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#1C326B]">
              Shopping Cart
            </h1>
            <p className="mt-1 !text-[16px] !text-[#4d4d4d]">
              {totalCount === 0
                ? 'Your cart is currently empty.'
                : `You have ${totalCount} ${totalCount === 1 ? 'item' : 'items'} in your cart.`}
            </p>
          </div>

          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-[18px] font-bold text-[#1C326B] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="my-16 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1C326B] text-[#FFB63F]">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-[#1C326B]">
              Your cart is empty
            </h2>
            <p className="mt-2 max-w-md !text-[16px] !text-[#4d4d4d]">
              Browse our latest laptops, audio gear, mobiles, and smart home electronics to get started.
            </p>
            <Link
              href="/search"
              className="mt-6 inline-flex items-center rounded-lg bg-[#FFB63F] px-6 py-3.5 !text-[18px] font-bold !text-[#1C326B] hover:brightness-95 transition"
            >
              Browse Electronics
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left Column: Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {/* Free Shipping Banner */}
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <Truck className="h-5 w-5 text-[#1C326B] shrink-0" />
                {amountRemaining === 0 ? (
                  <p className="!text-[16px] font-semibold !text-emerald-700">
                    Your order qualifies for FREE Express Shipping!
                  </p>
                ) : (
                  <p className="!text-[16px] !text-[#4d4d4d]">
                    Add{' '}
                    <strong className="text-[#1C326B]">
                      ${amountRemaining.toFixed(2)}
                    </strong>{' '}
                    more to unlock <strong className="text-[#1C326B]">FREE Express Shipping</strong>.
                  </p>
                )}
              </div>

              {items.map((item) => (
                <div
                  key={item.objectID}
                  className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <Link
                      href={`/product/${encodeURIComponent(item.objectID)}`}
                      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border border-slate-100 bg-white p-2"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-xs text-[#4d4d4d]">No img</span>
                      )}
                    </Link>

                    <div>
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#1C326B]">
                        {item.brand}
                      </span>
                      <Link
                        href={`/product/${encodeURIComponent(item.objectID)}`}
                        className="mt-0.5 block text-[18px] font-bold text-[#1C326B] hover:underline"
                      >
                        {item.name}
                      </Link>
                      <span className="mt-1 block text-[16px] font-bold text-[#4d4d4d]">
                        ${item.price.toFixed(2)} each
                      </span>
                    </div>
                  </div>

                  {/* Quantity & Line Total */}
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.objectID, item.quantity - 1)
                        }
                        className="px-3 py-1.5 text-base font-bold text-[#1C326B] hover:bg-slate-100"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center text-[16px] font-bold text-[#4d4d4d]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.objectID, item.quantity + 1)
                        }
                        className="px-3 py-1.5 text-base font-bold text-[#1C326B] hover:bg-slate-100"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <span className="min-w-24 text-right text-lg font-extrabold text-[#1C326B]">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item.objectID)}
                      aria-label="Remove item"
                      className="rounded-lg p-2 text-[#4d4d4d] hover:bg-red-50 hover:text-red-600 transition"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-sm font-semibold text-[#4d4d4d] hover:text-red-600 hover:underline"
                >
                  Clear Shopping Cart
                </button>
              </div>
            </div>

            {/* Right Column: Order Summary & Stripe Checkout Trigger */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-sm">
                <h2 className="text-xl font-extrabold text-[#1C326B]">
                  Order Summary
                </h2>

                <div className="mt-5 space-y-3 border-b border-slate-200 pb-5">
                  <div className="flex justify-between text-[16px] text-[#4d4d4d]">
                    <span>Subtotal ({totalCount} items)</span>
                    <span className="font-bold text-[#4d4d4d]">
                      ${subtotal.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[16px] text-[#4d4d4d]">
                    <span>Shipping</span>
                    <span className="font-bold text-[#1C326B]">
                      {shippingCost === 0 ? 'FREE' : `$${shippingCost.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-[16px] text-[#4d4d4d]">
                    <span>Estimated Tax (8%)</span>
                    <span className="font-bold text-[#4d4d4d]">
                      ${estimatedTax.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between">
                  <span className="text-lg font-extrabold text-[#1C326B]">
                    Order Total
                  </span>
                  <span className="text-2xl font-extrabold text-[#1C326B]">
                    ${orderTotal.toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutNotice(true)}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#FFB63F] px-6 py-3.5 text-[18px] font-bold text-[#1C326B] shadow-sm hover:brightness-95 transition"
                >
                  <CreditCard className="h-5 w-5" />
                  <span>Proceed to Checkout</span>
                </button>

                {checkoutNotice && (
                  <div className="mt-4 rounded-xl border border-[#1C326B]/20 bg-white p-3.5 text-sm text-[#4d4d4d]">
                    <p className="!text-sm !text-[#1C326B] font-semibold">
                      Stripe Checkout Ready
                    </p>
                    <p className="mt-1 !text-sm !text-[#4d4d4d]">
                      Cart payload (${orderTotal.toFixed(2)}) is structured and ready to connect to your <code>/api/checkout</code> Stripe session route.
                    </p>
                  </div>
                )}

                <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#4d4d4d]">
                  <ShieldCheck className="h-4 w-4 text-[#1C326B]" />
                  <span>256-bit SSL Encrypted Checkout via Stripe</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}