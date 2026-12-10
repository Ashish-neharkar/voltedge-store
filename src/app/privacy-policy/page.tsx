import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, Eye, Cookie, Mail, ArrowRight } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | VoltEdge Electronics',
  description:
    'Learn how VoltEdge Electronics collects, protects, and manages your personal data and privacy rights.',
};

const PRIVACY_SECTIONS = [
  {
    id: 'information-we-collect',
    title: '1. Information We Collect',
    paragraphs: [
      'When you browse VoltEdge Electronics, place an order, subscribe to our newsletter, or contact customer support, we collect information necessary to fulfill your purchases and improve your shopping experience.',
      'This includes contact details (name, email address, shipping and billing address, phone number), order transaction metadata, device/browser diagnostics, and product preferences.',
    ],
  },
  {
    id: 'how-we-use-data',
    title: '2. How We Use Your Information',
    paragraphs: [
      'We process personal data strictly for legitimate e-commerce operations: fulfilling and delivering orders, sending transactional order confirmations and warranty certificates, preventing fraudulent payments, and providing responsive customer support.',
      'If you opt into our product newsletter, we may send curated announcements regarding new hardware releases and seasonal promotions. You may unsubscribe at any time via the link in any email.',
    ],
  },
  {
    id: 'payment-security',
    title: '3. Payment Security & PCI-DSS Compliance',
    paragraphs: [
      'VoltEdge Electronics does not store full credit or debit card numbers on our application servers. All payment transactions are encrypted via TLS 1.3 and processed through PCI-DSS Level 1 certified payment infrastructure.',
    ],
  },
  {
    id: 'cookies-tracking',
    title: '4. Cookies & Local Storage Technologies',
    paragraphs: [
      'We use essential browser cookies and local storage to preserve your active shopping cart items, remember your recent search queries, and maintain session security across page transitions.',
      'You can manage or disable non-essential cookies at any time through your browser privacy settings without restricting access to product browsing.',
    ],
  },
  {
    id: 'your-privacy-rights',
    title: '5. Your Statutory Privacy Rights (GDPR, CCPA & Consumer Data Laws)',
    paragraphs: [
      'Depending on your jurisdiction, you have the right to request access to the personal data we hold about you, request correction of inaccurate records, request deletion of your personal data ("Right to be Forgotten"), and opt out of any non-essential data profiling.',
      'VoltEdge Electronics never sells, rents, or trades customer personal information to third-party data brokers.',
    ],
  },
  {
    id: 'data-retention',
    title: '6. Data Retention & International Safeguards',
    paragraphs: [
      'We retain order and warranty records only for as long as required to honor our 1-Year Official Manufacturer Warranty and comply with applicable tax, accounting, and consumer protection regulations.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-white">
      {/* Header Banner */}
      <section className="border-b border-slate-200/80 bg-gradient-to-r from-[#F5F6FA] via-[#EEF0F8] to-[#F5F6FA]">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#4F46E5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Data Protection &amp; Governance</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#4B5563] sm:text-base">
            Last Updated: December 1, 2026 &nbsp;·&nbsp; Effective Immediately
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Highlights Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-4">
            <Lock className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="mt-2.5 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Encrypted Payments
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
              256-bit SSL/TLS encryption with zero raw card storage on our
              servers.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-4">
            <Eye className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="mt-2.5 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Zero Data Selling
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
              We never sell or rent customer contact or purchase history to
              advertisers.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-4">
            <Cookie className="h-5 w-5 text-[#4F46E5]" aria-hidden="true" />
            <h2 className="mt-2.5 text-xs font-extrabold uppercase tracking-wider text-[#111827]">
              Full User Control
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4B5563]">
              Request export or deletion of your personal data at any time.
            </p>
          </div>
        </div>

        {/* Policy Clauses */}
        <div className="mt-10 space-y-8">
          {PRIVACY_SECTIONS.map((section) => (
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

        {/* Privacy Officer Contact Card */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/90 bg-[#EEF0F8] p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#4F46E5] shadow-2xs">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#111827]">
                Questions about your data or privacy rights?
              </h3>
              <p className="mt-0.5 text-xs text-[#4B5563]">
                Contact our Data Protection Team at{' '}
                <span className="font-semibold text-[#111827]">
                  privacy@voltedge-electronics.com
                </span>
              </p>
            </div>
          </div>

          <Link
            href="/contact"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#4F46E5] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4338CA] transition !no-underline"
          >
            <span>Contact Support</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}