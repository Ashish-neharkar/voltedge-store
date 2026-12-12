'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Zap,
  Search,
  User,
  ShoppingCart,
  Menu,
  X,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import FederatedSearchBar from './FederatedSearchBar';

interface NavbarProps {
  onAskAgent?: (prompt: string) => void;
}

const NAV_LINKS = [
  { label: 'Laptops', href: '/category/laptops' },
  { label: 'Mobiles', href: '/category/mobiles' },
  { label: 'Audio', href: '/category/audio' },
  { label: 'Gaming', href: '/category/gaming' },
  { label: 'Smart Home', href: '/category/smart-home' },
];

export default function Navbar({ onAskAgent }: NavbarProps) {
  const pathname = usePathname();
  const cartState = useCart() as unknown as {
    totalItems?: number;
    cartCount?: number;
    items?: Array<{ quantity?: number }>;
  };

  const badgeCount =
    typeof cartState.totalItems === 'number'
      ? cartState.totalItems
      : typeof cartState.cartCount === 'number'
        ? cartState.cartCount
        : Array.isArray(cartState.items)
          ? cartState.items.reduce((sum, item) => sum + (item.quantity || 1), 0)
          : 0;

  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    }
    if (searchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      {/* Top Utility Bar */}
      <div className="bg-[#EEF0F8] px-4 py-1.5 text-center text-[11px] sm:text-xs font-medium text-[#4B5563]">
        Free Express Shipping on Orders Over $99 &nbsp;|&nbsp; 1-Year Official
        Warranty &nbsp;|&nbsp; 24/7 Live Support
      </div>

      {/* Main Header Row */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Left: Mobile Menu Button + VoltEdge Brand Logo (Links to Homepage) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex cursor-pointer rounded-lg p-2 text-[#111827] hover:bg-[#F5F6FA] lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

            <Link
              href="/"
              aria-label="VoltEdge Home"
              className="flex items-center gap-2 !no-underline"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4F46E5] text-white shadow-sm">
                <Zap className="h-4 w-4 fill-current" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-[#111827]">
                VOLTEDGE
              </span>
            </Link>
          </div>

          {/* Center: Clean Single-Line Department Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7">
            {NAV_LINKS.map((item) => {
              const isActive = pathname.startsWith(item.href.split('?')[0]);
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`relative whitespace-nowrap py-1 text-sm font-semibold transition !no-underline ${
                    isActive
                      ? 'text-[#4F46E5]'
                      : 'text-[#111827] hover:text-[#4F46E5]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-[#4F46E5]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Inline Search Icon, AI Advisor, Account & Cart */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search catalog"
              className={`hidden md:inline-flex cursor-pointer items-center justify-center rounded-full p-2.5 transition ${
                searchOpen
                  ? 'bg-[#4F46E5] text-white'
                  : 'text-[#111827] hover:bg-[#F5F6FA] hover:text-[#4F46E5]'
              }`}
            >
              <Search className="h-5 w-5" />
            </button>

            {onAskAgent && (
              <button
                type="button"
                onClick={() =>
                  onAskAgent('Help me find the best electronics product today.')
                }
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#4F46E5]/25 bg-[#EEF0F8] px-3 py-1.5 text-xs font-bold text-[#4F46E5] hover:bg-[#4F46E5] hover:text-white transition"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>AI Advisor</span>
              </button>
            )}

            <Link
              href="/contact"
              aria-label="Account & Support"
              className="inline-flex cursor-pointer rounded-full p-2 text-[#111827] hover:bg-[#F5F6FA] hover:text-[#4F46E5] transition"
            >
              <User className="h-5 w-5" />
            </Link>

            <Link
              href="/cart"
              aria-label="Shopping Cart"
              className="relative inline-flex cursor-pointer rounded-full p-2 text-[#111827] hover:bg-[#F5F6FA] hover:text-[#4F46E5] transition"
            >
              <ShoppingCart className="h-5 w-5" />
              {badgeCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[10px] font-bold text-white">
                  {badgeCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Always-Visible Inline Federated Search Bar */}
        <div className="pb-3 md:hidden">
          <FederatedSearchBar
            variant="mobile-inline"
            autoFocus={false}
            onAskAgent={onAskAgent}
          />
        </div>
      </div>

      {/* Desktop Federated Search Overlay */}
      {searchOpen && (
        <div
          ref={searchWrapperRef}
          className="hidden md:block border-t border-slate-200/80 bg-white/98 shadow-xl"
        >
          <div className="mx-auto max-w-4xl px-6 py-4">
            <FederatedSearchBar
              variant="overlay"
              autoFocus={true}
              onAskAgent={onAskAgent}
              onClose={() => setSearchOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Mobile Slide-Down Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <nav className="space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-[#111827] hover:bg-[#F5F6FA] hover:text-[#4F46E5] !no-underline"
              >
                <span>{item.label}</span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs font-semibold text-[#4B5563]">
            <Link
              href="/contact#about"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#4F46E5]"
            >
              About VoltEdge
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#4F46E5]"
            >
              Contact Support
            </Link>
            <Link
              href="/privacy-policy"
              onClick={() => setMobileMenuOpen(false)}
              className="hover:text-[#4F46E5]"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}