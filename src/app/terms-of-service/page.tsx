import React from 'react';
import Link from 'next/link';
import { FileText, Truck, RotateCcw, ShieldCheck, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'Terms & Conditions | VoltEdge Electronics',
  description:
    'Review VoltEdge Electronics Terms of Service, 1-Year Official Warranty, shipping policies, and 30-day return terms.',
};

const TERMS_SECTIONS = [
  {
    id: 'acceptance-of-terms',
    title: '1. Acceptance of Terms',
    paragraphs: [
      'By accessing or purchasing products from VoltEdge Electronics, you agree to be bound by these Terms & Conditions and all applicable e-commerce, consumer protection, and electronic transaction laws.',
      'We reserve the right to update product specifications, pricing, and these terms periodically. Continued use of the storefront following updates constitutes acceptance of the revised terms.',
    ],
  },
  {
    id: 'orders-pricing',
    title: '2. Orders, Pricing & Payment Authorization',
    paragraphs: [
      'All prices are listed in United States Dollars (USD) unless otherwise stated and exclude applicable local sales taxes calculated at checkout. We strive for 100% catalog accuracy; however, in the rare event of a typographical pricing error, VoltEdge reserves the right to cancel affected orders and issue an immediate full refund.',
      'Orders are confirmed once payment authorization succeeds through our encrypted checkout processor.',
    ],
  },
  {
    id: 'shipping-delivery',
    title: '3. Shipping, Delivery & Risk of Loss',
    paragraphs: [
      'Orders totaling $99.00 or more—and eligible items marked with Free Shipping—qualify for complimentary standard express shipping (2–4 business days). Orders under $99.00 incur a flat $9.99 tracked express shipping fee.',
      'Tracking numbers are issued immediately upon warehouse dispatch. Risk of loss and title pass to the customer upon verified carrier delivery.',
    ],
  },
  {
    id: 'returns-refunds',
    title: '4. 30-Day Return & Exchange Policy',
    paragraphs: [
      'You may return any hardware or accessory within 30 calendar days of delivery for a full refund or exchange, provided the item is returned in original condition with all manufacturer packaging, cables, and serial labels intact.',
      'Approved refunds are credited back to the original payment method within 3–5 business days following warehouse inspection.',
    ],
  },
  {
    id: 'official-warranty',
    title: '5. 1-Year Official Manufacturer Warranty',
    paragraphs: [
      'Every product sold by VoltEdge Electronics is 100% authentic and backed by a 1-Year Official Manufacturer Warranty covering defects in materials and workmanship under normal consumer use.',
      'The warranty does not cover accidental physical damage, liquid exposure, unauthorized third-party repairs, or normal battery wear over time.',
    ],
  },
  {
    id: 'governing-law',
    title: '6. Limitation of Liability & Governing Law',
    paragraphs: [
      'To the fullest extent permitted by applicable consumer law, VoltEdge Electronics shall not be liable for indirect, incidental, or consequential damages arising from product misuse or inability to use purchased hardware.',
      'These Terms & Conditions are governed by and construed in accordance with applicable commercial and consumer protection laws, without regard to conflict-of-law principles.',
    ],
  },
];

export default function TermsOfServicePage() {
  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="border-b border-slate-200/80 bg-gradient-to-r from-[#F5F6FA] via-[#EEF0F8] to-[#F5F6FA]">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#4F46E5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Store Policies &amp; Consumer Terms</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4B5563] sm:text-base">
            Last Updated: December 1, 2026 &nbsp;·&nbsp; VoltEdge Electronics
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Key Guarantees Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-4">
            <Truck className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="mt-2.5 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Free Shipping $99+
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
              2–4 business day tracked express delivery across eligible orders.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-4">
            <RotateCcw className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="mt-2.5 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              30-Day Returns
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
              Simple 30-day return or exchange window on original-condition
              items.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-4">
            <ShieldCheck className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="mt-2.5 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              1-Year Warranty
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
              Official hardware warranty protection included on every device.
            </p>
          </div>
        </div>

        {/* Terms Clauses */}
        <div className="mt-10 space-y-8">
          {TERMS_SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="border-b border-slate-100 pb-8 last:border-b-0"
            >
              <h2 className="text-lg font-extrabold text-[#111827] sm:text-xl">
                {section.title}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#4B5563]">
                {section.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Footer Cross-Link */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/90 bg-[#EEF0F8] p-6 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-sm font-extrabold text-[#111827]">
              Looking for our data protection practices?
            </h3>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Read how we safeguard your personal information and payment
              security.
            </p>
          </div>

          <Link
            href="/privacy-policy"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4338CA] transition !no-underline"
          >
            <span>Read Privacy Policy</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}