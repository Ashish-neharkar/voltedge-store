'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { MessageSquare, Zap, Check } from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import Navbar from './Navbar';
import AgentChatPanel from '../agent/AgentChatPanel';

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white">
      <div className="bg-[#EEF0F8] px-4 py-1.5 text-center text-[11px] sm:text-xs font-medium text-[#4B5563]">
        Free Express Shipping on Orders Over $99 &nbsp;|&nbsp; 1-Year Official
        Warranty &nbsp;|&nbsp; 24/7 Live Support
      </div>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
            <Zap className="h-4 w-4 fill-current" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-[#111827]">
            VOLTEDGE
          </span>
        </div>
      </div>
    </header>
  );
}

export default function StoreShell({ children }: { children: React.ReactNode }) {
  const {
    isChatOpen,
    setIsChatOpen,
    externalPrompt,
    askAgent,
    clearExternalPrompt,
  } = useChat();

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <div className="min-h-screen bg-white text-[#4B5563]">
      {/* Main Website Container */}
      <div
        className={`min-w-0 overflow-x-hidden transition-all duration-300 ease-in-out ${
          isChatOpen ? 'w-full lg:w-[70%]' : 'w-full'
        }`}
      >
        <Suspense fallback={<NavbarFallback />}>
          <Navbar onAskAgent={askAgent} />
        </Suspense>

        <main className="bg-white">{children}</main>

        {/* Dark Slate Footer (#0F172A) */}
        <footer className="mt-16 bg-[#0F172A] text-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
              {/* Column 1: Brand Summary (4 cols) */}
              <div className="lg:col-span-4">
                <Link href="/" className="inline-flex items-center gap-2 !no-underline">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white">
                    <Zap className="h-4 w-4 fill-current" />
                  </div>
                  <span className="text-lg font-extrabold tracking-tight text-white">
                    VOLTEDGE
                  </span>
                </Link>
                <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-300">
                  Your one-stop destination for flagship smartphones, laptops,
                  studio audio, and smart workspace gear.
                </p>
              </div>

              {/* Column 2: Quick Links (2 cols) */}
              <div className="lg:col-span-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Quick Links
                </h3>
                <ul className="mt-3.5 space-y-2 text-xs">
                  <li>
                    <Link href="/" className="!text-xs !text-slate-200 hover:!text-white transition">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link href="/search" className="!text-xs !text-slate-200 hover:!text-white transition">
                      All Products
                    </Link>
                  </li>
                  <li>
                    <Link href="/search?q=deals" className="!text-xs !text-slate-200 hover:!text-white transition">
                      Flash Deals
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="!text-xs !text-slate-200 hover:!text-white transition">
                      About Us
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Column 3: Customer Service (2 cols) */}
              <div className="lg:col-span-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Customer Service
                </h3>
                <ul className="mt-3.5 space-y-2 text-xs">
                  <li>
                    <Link href="/contact" className="!text-xs !text-slate-200 hover:!text-white transition">
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link href="/cart" className="!text-xs !text-slate-200 hover:!text-white transition">
                      Shopping Cart
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy-policy" className="!text-xs !text-slate-200 hover:!text-white transition">
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms-of-service" className="!text-xs !text-slate-200 hover:!text-white transition">
                      Terms of Service
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Column 4: Newsletter (4 cols) */}
              <div className="lg:col-span-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Newsletter
                </h3>
                <p className="mt-3.5 text-xs leading-relaxed text-slate-300">
                  Subscribe to get updates on new arrivals, exclusive deals, and
                  tech drops.
                </p>
                {subscribed ? (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500/15 px-4 py-2 text-xs font-medium text-emerald-300">
                    <Check className="h-4 w-4" />
                    <span>Thanks for subscribing to VoltEdge!</span>
                  </div>
                ) : (
                  <form onSubmit={handleNewsletter} className="mt-4 flex gap-2">
                    <input
                      type="email"
                      required
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:border-[#4F46E5] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-bold text-white hover:bg-[#4338CA] transition"
                    >
                      Subscribe
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
              <p className="!text-xs !text-slate-400">
                © 2026 VoltEdge Electronics. All Rights Reserved.
              </p>
              <div className="flex items-center gap-6">
                <Link
                  href="/terms-of-service"
                  className="!text-xs !text-white hover:!text-indigo-300 transition"
                >
                  Terms &amp; Conditions
                </Link>
                <Link
                  href="/privacy-policy"
                  className="!text-xs !text-white hover:!text-indigo-300 transition"
                >
                  Privacy Policy
                </Link>
              </div>
            </div>
          </div>
        </footer>
      </div>

      {/* Floating AI Advisor Button */}
      {!isChatOpen && (
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          aria-label="Open Shopping Advisor"
          className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-xl ring-4 ring-white hover:bg-[#4338CA] hover:scale-105 transition"
        >
          <MessageSquare className="h-6 w-6 fill-current" />
        </button>
      )}

      {/* Right-Side 30% Shopping Assistant Drawer */}
      <Suspense fallback={null}>
        <AgentChatPanel
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          externalPrompt={externalPrompt}
          onClearExternalPrompt={clearExternalPrompt}
        />
      </Suspense>
    </div>
  );
}