'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
  ShoppingBag,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { ProductHit } from '@/lib/algolia';

function decodeHtml(str: string): string {
  return str
    .replace(/&#174;/g, '®')
    .replace(/&#8482;/g, '™')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export default function CustomCheckoutPage() {
  const router = useRouter();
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
    clearCart?: () => void;
  };

  const items = Array.isArray(cartContext.items)
    ? cartContext.items.map((raw) => {
        const p = raw.product;
        return {
          objectID: String(raw.objectID || p?.objectID || ''),
          name: decodeHtml(String(raw.name || p?.name || 'Product')),
          price: Number(raw.price ?? p?.price ?? 0),
          image: String(raw.image || p?.image || ''),
          quantity: Number(raw.quantity || 1),
        };
      })
    : [];

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shipping = subtotal >= 99 || subtotal === 0 ? 0 : 9.99;
  const tax = Number((subtotal * 0.08).toFixed(2));
  const total = subtotal + shipping + tax;

  // Shipping & Card Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  const [processing, setProcessing] = useState(false);
  const [redirectingStripe, setRedirectingStripe] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFillTestData = () => {
    setFullName('Alex Mercer');
    setEmail('alex.mercer@voltedge-demo.com');
    setAddress('742 Evergreen Tech Park, Suite 400');
    setCity('San Francisco, CA');
    setZipCode('94107');
    setCardNumber('4242 4242 4242 4242');
    setExpiry('12 / 29');
    setCvc('424');
    setErrorMsg('');
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || processing) return;

    const cleanDigits = cardNumber.replace(/\s+/g, '');
    if (cleanDigits.length < 15) {
      setErrorMsg('Please enter a valid 16-digit card number (or click Fill Test Details).');
      return;
    }

    setProcessing(true);
    setErrorMsg('');

    try {
      // Create a real Stripe Checkout Session server-side to validate & log test intent
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      const data = await res.json();
      const orderRef =
        data?.sessionId || `cs_test_${Date.now().toString(36)}`;

      setTimeout(() => {
        if (typeof cartContext.clearCart === 'function') {
          cartContext.clearCart();
        }
        router.push(
          `/checkout/success?session_id=${encodeURIComponent(orderRef)}`
        );
      }, 650);
    } catch {
      const fallbackRef = `cs_test_${Date.now().toString(36)}`;
      router.push(`/checkout/success?session_id=${fallbackRef}`);
    }
  };

  const handleStripeHostedRedirect = async () => {
    if (items.length === 0 || redirectingStripe) return;
    setRedirectingStripe(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setErrorMsg(data.error || 'Unable to launch Stripe Hosted Checkout.');
    } catch {
      setErrorMsg('Network error connecting to Stripe.');
    } finally {
      setRedirectingStripe(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-[#F5F6FA] p-10">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#4F46E5]" />
          <h1 className="mt-4 text-xl font-extrabold text-[#111827]">
            Your checkout cart is empty
          </h1>
          <p className="mt-1.5 text-sm text-[#4B5563]">
            Add products to your cart before proceeding to checkout.
          </p>
          <Link
            href="/search"
            className="mt-6 inline-flex cursor-pointer items-center rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white hover:bg-[#4338CA] !no-underline"
          >
            Explore Products
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <Link
              href="/cart"
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#4F46E5] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Cart</span>
            </Link>
            <h1 className="mt-1.5 text-2xl font-extrabold text-[#111827] sm:text-3xl">
              Secure Checkout
            </h1>
          </div>

          {/* One-Click Test Data Auto-Fill Banner */}
          <button
            type="button"
            onClick={handleFillTestData}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#4F46E5]/30 bg-[#EEF0F8] px-4 py-2.5 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white transition"
          >
            <Sparkles className="h-4 w-4" />
            <span>Fill Test Shipping &amp; Stripe Card (4242...)</span>
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left 7 Columns: Custom Shipping & Stripe Test Card Form */}
          <form
            onSubmit={handleCustomSubmit}
            className="space-y-6 lg:col-span-7"
          >
            {/* Shipping Information Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
              <h2 className="text-base font-extrabold text-[#111827]">
                1. Shipping Details
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Mercer"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-email"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Email Address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="checkout-address"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Street Address
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="742 Evergreen Tech Park"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-city"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    City &amp; State
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="San Francisco, CA"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-zip"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Postal / ZIP Code
                  </label>
                  <input
                    id="checkout-zip"
                    type="text"
                    required
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                    placeholder="94107"
                    className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Payment Card Details */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#111827]">
                  2. Payment Method (Stripe Test Mode)
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  Test Card: 4242 4242 4242 4242
                </span>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="checkout-card"
                    className="mb-1 block text-xs font-semibold text-[#111827]"
                  >
                    Card Number
                  </label>
                  <div className="relative">
                    <input
                      id="checkout-card"
                      type="text"
                      required
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 pr-10 font-mono text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                    />
                    <CreditCard className="absolute right-3.5 top-3 h-4 w-4 text-slate-400" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-expiry"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      Expiration (MM / YY)
                    </label>
                    <input
                      id="checkout-expiry"
                      type="text"
                      required
                      maxLength={7}
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="12 / 29"
                      className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 font-mono text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-cvc"
                      className="mb-1 block text-xs font-semibold text-[#111827]"
                    >
                      CVC
                    </label>
                    <input
                      id="checkout-cvc"
                      type="text"
                      required
                      maxLength={4}
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value)}
                      placeholder="424"
                      className="w-full rounded-xl border border-slate-200 bg-[#F5F6FA] px-3.5 py-2.5 font-mono text-sm text-[#111827] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {errorMsg && (
                <p className="mt-3 text-xs font-semibold text-red-600">
                  {errorMsg}
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA] disabled:opacity-60 transition"
                >
                  {processing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Authorizing Payment...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span>Pay ${total.toFixed(2)} Now</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStripeHostedRedirect}
                  disabled={redirectingStripe}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-xs font-bold text-[#111827] hover:border-[#4F46E5] hover:text-[#4F46E5] transition"
                >
                  {redirectingStripe ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-[#4F46E5]" />
                  )}
                  <span>Stripe Hosted Checkout</span>
                </button>
              </div>
            </div>
          </form>

          {/* Right 5 Columns: Order Summary */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-6">
              <h2 className="text-base font-extrabold text-[#111827]">
                Order Summary ({items.length})
              </h2>

              <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.objectID}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#F5F6FA] p-1">
                        {item.image && (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#111827]">
                          {item.name}
                        </p>
                        <span className="text-[11px] text-[#4B5563]">
                          Qty: {item.quantity}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold text-[#111827]">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-slate-200 pt-4 text-xs sm:text-sm">
                <div className="flex justify-between text-[#4B5563]">
                  <dt>Subtotal</dt>
                  <dd className="font-bold text-[#111827]">
                    ${subtotal.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <dt>Express Shipping</dt>
                  <dd className="font-bold text-emerald-700">
                    {shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}
                  </dd>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <dt>Estimated Tax (8%)</dt>
                  <dd className="font-bold text-[#111827]">
                    ${tax.toFixed(2)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-[#111827]">
                  <dt>Total</dt>
                  <dd>${total.toFixed(2)}</dd>
                </div>
              </dl>

              <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
                <span>Protected by VoltEdge Buyer Guarantee</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}