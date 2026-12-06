'use client';

import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import {
  Search,
  ShoppingCart,
  User,
  ChevronDown,
  Zap,
  Menu,
  X,
} from 'lucide-react';
import { ELECTRONICS_NAV, NavCategory } from '@/data/navigation';
import FederatedSearchBar from './FederatedSearchBar';

interface NavbarProps {
  onAskAgent: (prompt: string) => void;
}

export default function Navbar({ onAskAgent }: NavbarProps) {
  const [activeMenu, setActiveMenu] = useState<NavCategory | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalCount } = useCart();
  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white shadow-sm"
      onMouseLeave={() => setActiveMenu(null)}
    >
      {/* Top Utility Bar */}
      <div className="bg-[#1C326B] px-4 py-2 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="text-sm font-medium text-white">
            Free Express Shipping on Orders Over $99 | 1-Year Official Warranty
          </span>
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/search?q=deals"
              className="!text-[15px] !text-white hover:!text-[#FFB63F] transition"
            >
              Today&apos;s Deals
            </Link>
            <Link
              href="/support"
              className="!text-[15px] !text-white hover:!text-[#FFB63F] transition"
            >
              Customer Support
            </Link>
          </div>
        </div>
      </div>

      {/* Main White Navigation Bar */}
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 !no-underline"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1C326B] text-[#FFB63F]">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <div className="leading-none">
            <span className="block text-xl font-extrabold tracking-tight text-[#1C326B]">
              VOLTEDGE
            </span>
            <span className="block text-[11px] font-semibold tracking-widest text-[#4d4d4d]">
              ELECTRONICS
            </span>
          </div>
        </Link>

        {/* 5 Short Single-Line Navigation Menus */}
        <nav className="hidden lg:flex items-center gap-2">
          {ELECTRONICS_NAV.map((category) => {
            const isActive = activeMenu?.id === category.id;
            return (
              <div
                key={category.id}
                onMouseEnter={() => setActiveMenu(category)}
                className="relative"
              >
                <button
                  type="button"
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[17px] font-semibold transition ${
                    isActive
                      ? 'bg-[#1C326B] text-white'
                      : 'text-[#1C326B] hover:bg-slate-100'
                  }`}
                >
                  <span>{category.title}</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-150 ${
                      isActive ? 'rotate-180 text-[#FFB63F]' : 'text-[#1C326B]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Search Toggle Button (Stays active until X is clicked) */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen((prev) => !prev);
              setActiveMenu(null);
            }}
            aria-label="Search electronics"
            className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
              isSearchOpen
                ? 'border-[#1C326B] bg-[#1C326B] text-white ring-2 ring-[#FFB63F]'
                : 'border-slate-300 bg-white text-[#1C326B] hover:border-[#1C326B]'
            }`}
          >
            {isSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <button
            type="button"
            aria-label="Account"
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full text-[#1C326B] hover:bg-slate-100 transition"
          >
            <User className="h-5 w-5" />
          </button>

          <Link
            href="/cart"
            aria-label="Shopping Cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#1C326B] hover:bg-slate-100 transition !no-underline"
          >
            <ShoppingCart className="h-5 w-5" />
              {totalCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFB63F] px-1 text-[11px] font-extrabold text-[#1C326B]">
                {totalCount}
              </span>
            )}
          </Link>

          <Link
            href="/search?q=deals"
            className="hidden sm:inline-flex items-center justify-center whitespace-nowrap rounded-lg bg-[#FFB63F] px-4 py-2.5 !text-[16px] font-bold !text-[#1C326B] shadow-sm hover:brightness-95 transition"
          >
            Flash Deals
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden rounded-lg p-2 text-[#1C326B] hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mega Submenu Dropdown */}
      {activeMenu && !isSearchOpen && (
        <div
          onMouseEnter={() => setActiveMenu(activeMenu)}
          onMouseLeave={() => setActiveMenu(null)}
          className="hidden lg:block border-t border-slate-200 bg-white shadow-xl"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-12 gap-8 px-8 py-8">
            <div className="col-span-8 grid grid-cols-2 gap-8">
              {activeMenu.columns.map((col) => (
                <div key={col.heading}>
                  <h3 className="border-b border-slate-200 pb-2 text-sm font-bold uppercase tracking-wider text-[#1C326B]">
                    {col.heading}
                  </h3>
                  <ul className="mt-3 space-y-2.5">
                    {col.items.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          onClick={() => setActiveMenu(null)}
                          className="inline-flex items-center gap-2 text-[18px] font-medium text-[#1C326B] hover:underline"
                        >
                          <span>{item.label}</span>
                          {item.tag && (
                            <span className="rounded bg-[#FFB63F] px-2 py-0.5 text-xs font-bold text-[#1C326B]">
                              {item.tag}
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="col-span-4 rounded-xl border border-slate-200 bg-slate-50 p-6 flex flex-col justify-between">
              <div>
                <span className="inline-block rounded bg-[#1C326B] px-2.5 py-1 text-xs font-bold tracking-wider text-white">
                  {activeMenu.featured.badge}
                </span>
                <h4 className="mt-3 text-xl font-bold text-[#1C326B]">
                  {activeMenu.featured.title}
                </h4>
                <p className="mt-2 !text-[16px] !text-[#4d4d4d]">
                  {activeMenu.featured.subtitle}
                </p>
              </div>
              <Link
                href={activeMenu.featured.href}
                onClick={() => setActiveMenu(null)}
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#FFB63F] px-4 py-2.5 !text-[16px] font-bold !text-[#1C326B] hover:brightness-95 transition"
              >
                Shop {activeMenu.title} →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4">
          {ELECTRONICS_NAV.map((cat) => (
            <div key={cat.id} className="border-b border-slate-100 pb-3">
              <p className="font-bold text-[#1C326B]">{cat.title}</p>
              <div className="mt-2 grid grid-cols-1 gap-2 pl-2">
                {cat.columns.flatMap((c) => c.items).map((sub) => (
                  <Link
                    key={sub.label}
                    href={sub.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[18px] text-[#1C326B] hover:underline"
                  >
                    {sub.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Expandable Federated Search Bar (Only closes when X is clicked) */}
      <FederatedSearchBar
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onAskAgent={onAskAgent}
      />
    </header>
  );
}