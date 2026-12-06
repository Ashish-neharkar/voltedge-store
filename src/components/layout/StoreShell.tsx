'use client';

import React from 'react';
import Link from 'next/link';
import { MessageSquare, Zap } from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import Navbar from './Navbar';
import AgentChatPanel from '../agent/AgentChatPanel';

export default function StoreShell({ children }: { children: React.ReactNode }) {
  const {
    isChatOpen,
    setIsChatOpen,
    externalPrompt,
    askAgent,
    clearExternalPrompt,
  } = useChat();

  return (
    <div className="min-h-screen bg-white text-[#4d4d4d]">
      {/* Main Website Container: 100% when chat closed, 70% on desktop when chat open */}
      <div
        className={`transition-all duration-300 ease-in-out ${
          isChatOpen ? 'w-full lg:w-[70%]' : 'w-full'
        }`}
      >
        <Navbar onAskAgent={askAgent} />

        <main className="bg-white">{children}</main>

        {/* Structured 4-Column Footer */}
        <footer className="mt-20 border-t border-slate-200 bg-[#1C326B] text-white">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {/* Column 1: Electronics */}
              <div>
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-[#FFB63F] text-[#1C326B]">
                    <Zap className="h-5 w-5 fill-current" />
                  </div>
                  <h3 className="text-xl font-extrabold text-white">
                    Electronics
                  </h3>
                </div>
                <p className="mt-4 !text-[16px] !text-slate-200">
                  Cutting-edge tech and electronics for every lifestyle.
                </p>
              </div>

              {/* Column 2: Shop */}
              <div>
                <h3 className="text-lg font-bold uppercase tracking-wider text-[#FFB63F]">
                  Shop
                </h3>
                <ul className="mt-4 space-y-2.5">
                  <li>
                    <Link
                      href="/search?sort=best-sellers"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      Best Sellers
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/search?sort=new-arrivals"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      New Arrivals
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/search?q=deals"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      Deals
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Column 3: Support */}
              <div>
                <h3 className="text-lg font-bold uppercase tracking-wider text-[#FFB63F]">
                  Support
                </h3>
                <ul className="mt-4 space-y-2.5">
                  <li>
                    <Link
                      href="/contact"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      Contact Us
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/faq"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      FAQ
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/warranty"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      Warranty
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Column 4: Legal */}
              <div>
                <h3 className="text-lg font-bold uppercase tracking-wider text-[#FFB63F]">
                  Legal
                </h3>
                <ul className="mt-4 space-y-2.5">
                  <li>
                    <Link
                      href="/privacy-policy"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/terms-of-service"
                      className="!text-[18px] !text-white hover:!text-[#FFB63F] transition"
                    >
                      Terms of Service
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* Bottom Copyright Bar */}
            <div className="mt-12 border-t border-white/15 pt-8 text-center sm:text-left">
              <p className="!text-[16px] !text-slate-200">
                © 2026 Electronics Demo for Algolia.
              </p>
            </div>
          </div>
        </footer>
      </div>

      {/* Floating Chat Icon (Bottom-Right when 30% panel is closed) */}
      {!isChatOpen && (
        <button
          type="button"
          onClick={() => setIsChatOpen(true)}
          aria-label="Open Shopping Assistant"
          className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#1C326B] text-[#FFB63F] shadow-xl ring-4 ring-white hover:scale-105 transition"
        >
          <MessageSquare className="h-6 w-6 fill-current" />
        </button>
      )}

      {/* Right-Side 30% Shopping Assistant Drawer */}
      <AgentChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        externalPrompt={externalPrompt}
        onClearExternalPrompt={clearExternalPrompt}
      />
    </div>
  );
}