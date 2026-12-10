'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Zap,
  ShieldCheck,
  Truck,
  Headphones,
  Award,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

const BRAND_STATS = [
  { value: '50,000+', label: 'Devices Delivered Nationwide' },
  { value: '4.9 / 5', label: 'Average Verified Customer Rating' },
  { value: '24 / 7', label: 'Dedicated Technical Support' },
  { value: '1-Year', label: 'Official Hardware Warranty' },
];

const BRAND_PILLARS = [
  {
    icon: ShieldCheck,
    title: '100% Authentic Hardware',
    description:
      'Every laptop, smartphone, and audio device is sourced directly from authorized global manufacturers with verifiable serial numbers.',
  },
  {
    icon: Award,
    title: 'Curated for Performance',
    description:
      'We test and benchmark every product line—from GaN fast chargers to studio headphones—so you never waste time sifting through clutter.',
  },
  {
    icon: Truck,
    title: 'Fast Express Fulfillment',
    description:
      'Same-day warehouse dispatch with complimentary 2–4 day express shipping on all orders over $99.',
  },
];

export default function ContactAndAboutPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order & Shipping Support');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) return;
    const ticketId = `VE-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedTicket(ticketId);
    setFullName('');
    setEmail('');
    setOrderNumber('');
    setMessage('');
  };

  return (
    <div className="bg-white">
      {/* 1. Unified Hero Banner (About VoltEdge + Contact) */}
      <section className="border-b border-slate-200/80 bg-gradient-to-r from-[#F5F6FA] via-[#EEF0F8] to-[#F5F6FA]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#4F46E5]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              <Zap className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>About VoltEdge &amp; Support</span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl lg:text-5xl">
              Engineered Gear. Human Support.
            </h1>

            <p className="mt-4 text-sm leading-relaxed text-[#4B5563] sm:text-base">
              VoltEdge Electronics was founded with a straightforward mission:
              make high-performance laptops, smartphones, studio audio, and
              workspace essentials effortless to discover, purchase, and own.
              Whether you need pre-purchase advice or warranty help, our team is
              here around the clock.
            </p>
          </div>

          {/* 4-Column Brand Metrics Bar */}
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {BRAND_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-2xs backdrop-blur"
              >
                <span className="block text-2xl font-extrabold tracking-tight text-[#4F46E5] sm:text-3xl">
                  {stat.value}
                </span>
                <span className="mt-1 block text-xs font-semibold text-[#4B5563]">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. About VoltEdge Story & Core Pillars */}
      <section
        id="about"
        aria-labelledby="about-voltedge-heading"
        className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              Who We Are
            </span>
            <h2
              id="about-voltedge-heading"
              className="mt-1 text-2xl font-extrabold text-[#111827] sm:text-3xl"
            >
              Built for Modern Workspaces &amp; Everyday Creators
            </h2>
          </div>

          <Link
            href="/search"
            className="inline-flex cursor-pointer items-center gap-1.5 text-xs sm:text-sm font-bold text-[#4F46E5] hover:underline"
          >
            <span>Explore Full Catalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
          {BRAND_PILLARS.map((pillar) => {
            const IconComponent = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-slate-200/90 bg-[#F5F6FA] p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#4F46E5] shadow-2xs">
                  <IconComponent className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-extrabold text-[#111827]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#4B5563]">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Contact Us Section (Interactive Support Form + Direct Channels) */}
      <section
        id="contact-form"
        aria-labelledby="contact-us-heading"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left 5 Columns: Direct Contact Channels */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                Get In Touch
              </span>
              <h2
                id="contact-us-heading"
                className="mt-1 text-2xl font-extrabold text-[#111827] sm:text-3xl"
              >
                Contact Customer Support
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                Have a question about compatibility, bulk business orders, or
                an existing shipment? Send us a message and a specialist will
                reply within 2 hours.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0F8] text-[#4F46E5]">
                  <Mail className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                    Email Support
                  </h3>
                  <p className="mt-0.5 text-sm font-semibold text-[#4F46E5]">
                    support@voltedge-electronics.com
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    Average response time under 2 hours
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0F8] text-[#4F46E5]">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                    Phone &amp; Technical Desk
                  </h3>
                  <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                    +1 (800) 555-0194
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    Mon – Sun, 24/7 Hardware &amp; Order Assistance
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF0F8] text-[#4F46E5]">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111827]">
                    Headquarters &amp; Fulfillment Hub
                  </h3>
                  <p className="mt-0.5 text-sm font-semibold text-[#111827]">
                    742 Evergreen Tech Park, Suite 400
                  </p>
                  <p className="text-xs text-[#4B5563]">
                    San Francisco, CA 94107, United States
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-[#F5F6FA] px-4 py-3 text-xs font-medium text-[#4B5563]">
                <Clock className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                <span>
                  Need instant product specs? Click the{' '}
                  <strong className="text-[#111827]">AI Advisor</strong> button
                  in the header anytime.
                </span>
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Interactive Contact Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-200/90 bg-[#F5F6FA] p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <Headphones
                  className="h-5 w-5 text-[#4F46E5]"
                  aria-hidden="true"
                />
                <h3 className="text-lg font-extrabold text-[#111827]">
                  Send Us a Message
                </h3>
              </div>

              {submittedTicket ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-6 rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-2xs"
                >
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h4 className="mt-3 text-base font-extrabold text-[#111827]">
                    Message Received!
                  </h4>
                  <p className="mt-1 text-xs sm:text-sm text-[#4B5563]">
                    Your support ticket{' '}
                    <strong className="font-mono text-[#4F46E5]">
                      {submittedTicket}
                    </strong>{' '}
                    has been created. A VoltEdge specialist will follow up
                    shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedTicket(null)}
                    className="mt-5 inline-flex cursor-pointer items-center rounded-xl bg-[#4F46E5] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#4338CA] transition"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-full-name"
                        className="mb-1 block text-xs font-bold text-[#111827]"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-full-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Mercer"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-slate-400 focus:border-[#4F46E5] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1 block text-xs font-bold text-[#111827]"
                      >
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex@example.com"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-slate-400 focus:border-[#4F46E5] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="mb-1 block text-xs font-bold text-[#111827]"
                      >
                        Inquiry Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#4F46E5] focus:outline-none"
                      >
                        <option value="Order & Shipping Support">
                          Order &amp; Shipping Support
                        </option>
                        <option value="Product & Compatibility Advice">
                          Product &amp; Compatibility Advice
                        </option>
                        <option value="1-Year Warranty & Returns">
                          1-Year Warranty &amp; Returns
                        </option>
                        <option value="Corporate & Bulk Orders">
                          Corporate &amp; Bulk Orders
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-order-number"
                        className="mb-1 block text-xs font-bold text-[#111827]"
                      >
                        Order Reference (Optional)
                      </label>
                      <input
                        id="contact-order-number"
                        type="text"
                        value={orderNumber}
                        onChange={(e) => setOrderNumber(e.target.value)}
                        placeholder="e.g. VE-849201"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-slate-400 focus:border-[#4F46E5] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1 block text-xs font-bold text-[#111827]"
                    >
                      How Can We Help? *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your question, device setup, or order..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder-slate-400 focus:border-[#4F46E5] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#4338CA] transition sm:w-auto"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Message</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}