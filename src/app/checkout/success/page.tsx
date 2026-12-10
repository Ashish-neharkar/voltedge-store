'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, ArrowRight, PackageCheck, ShieldCheck } from 'lucide-react';
import { useCart } from '@/context/CartContext';

function CheckoutSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id') || '';
  const cartContext = useCart() as unknown as {
    clearCart?: () => void;
  };

  useEffect(() => {
    if (sessionId && typeof cartContext.clearCart === 'function') {
      cartContext.clearCart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/90 bg-[#F5F6FA] p-8 text-center sm:p-12 shadow-2xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>

          <span className="mt-4 inline-block rounded-full bg-[#4F46E5]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#4F46E5]">
            Order Confirmed
          </span>

          <h1 className="mt-3 text-2xl font-extrabold text-[#111827] sm:text-3xl">
            Payment Successful!
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4B5563]">
            Thank you for shopping with VoltEdge Electronics. Your payment was
            processed in test mode and your order is being prepared for
            express dispatch.
          </p>

          {sessionId && (
            <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-[#4B5563] shadow-2xs">
              <PackageCheck
                className="h-4 w-4 text-[#4F46E5]"
                aria-hidden="true"
              />
              <span>
                Order Reference:{' '}
                <strong className="font-mono text-[#111827]">
                  {sessionId.slice(-12).toUpperCase()}
                </strong>
              </span>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/search"
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3 text-sm font-bold text-white hover:bg-[#4338CA] transition !no-underline"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="inline-flex cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-[#111827] hover:border-[#4F46E5] transition !no-underline"
            >
              Back to Home
            </Link>
          </div>

          <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-[#4B5563]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#4F46E5]" />
            <span>1-Year Official VoltEdge Manufacturer Warranty Included</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <div className="h-64 animate-pulse rounded-3xl bg-[#F5F6FA]" />
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}