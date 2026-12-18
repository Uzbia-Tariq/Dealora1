"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Heart,
  Menu,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { CATEGORY_TREE } from "@/data/categories";
import { useDealora } from "@/components/DealoraProvider";
import { formatRelativeTime } from "@/lib/format";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/deals", label: "Deals" },
  { href: "/sales", label: "Sales" },
  { href: "/new-arrivals", label: "New Arrivals" },
  { href: "/brands", label: "Brands" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    wishlistIds,
    notifications,
    markNotificationsRead,
    setAssistantOpen,
  } = useDealora();

  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");

  const unreadCount = notifications.filter((n) => !n.read).length;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/explore?q=${encodeURIComponent(searchText.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-ivory/95 backdrop-blur-md">
      {/* Subtle Top Intelligence Bar */}
      <div className="border-b border-stone-200/60 bg-ink text-ivory">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-[11px] sm:px-6">
          <p className="truncate">
            <span className="font-semibold text-emerald-300">DEALORA Intelligence</span>
            <span className="mx-2 text-stone-500">·</span>
            <span className="text-stone-300">Pakistan&apos;s shopping universe, simplified.</span>
          </p>
          <div className="hidden items-center gap-4 sm:flex text-stone-300">
            <Link href="/price-drops" className="hover:text-white transition">
              Biggest Price Drops
            </Link>
            <Link href="/ending-soon" className="hover:text-white transition">
              Ending Soon
            </Link>
            <Link href="/admin" className="hover:text-emerald-300 transition">
              Sync &amp; Ops
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-jade-600 font-serif text-lg font-bold text-white shadow-sm group-hover:bg-jade-700 transition">
              D
            </span>
            <div className="leading-none">
              <span className="block font-sans text-lg font-extrabold tracking-tight text-ink">
                DEALORA
              </span>
              <span className="hidden text-[10px] font-medium tracking-wider text-slateMuted uppercase sm:block">
                Shopping Intelligence
              </span>
            </div>
          </Link>

          {/* Desktop Main Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-ink text-white"
                      : "text-ink/80 hover:bg-stone-200/60 hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            {/* Categories Mega Menu Trigger */}
            <div
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <Link
                href="/categories"
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  pathname.startsWith("/categories")
                    ? "bg-ink text-white"
                    : "text-ink/80 hover:bg-stone-200/60 hover:text-ink"
                }`}
              >
                Categories
                <ChevronDown className="h-3.5 w-3.5" />
              </Link>

              {megaOpen && (
                <div className="absolute left-0 top-full pt-2 w-[680px]">
                  <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xl grid grid-cols-3 gap-5">
                    {CATEGORY_TREE.map((cat) => (
                      <div key={cat.slug}>
                        <Link
                          href={`/categories/${cat.slug}`}
                          onClick={() => setMegaOpen(false)}
                          className="text-xs font-bold uppercase tracking-wider text-jade-700 hover:underline"
                        >
                          {cat.name}
                        </Link>
                        <ul className="mt-2 space-y-1">
                          {cat.subcategories.slice(0, 6).map((sub) => (
                            <li key={sub.slug}>
                              <Link
                                href={`/explore?category=${cat.slug}&subcategory=${sub.slug}`}
                                onClick={() => setMegaOpen(false)}
                                className="text-xs text-slateMuted hover:text-ink transition"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-sm text-slateMuted hover:border-stone-300 hover:text-ink transition"
            aria-label="Open smart search"
          >
            <Search className="h-4 w-4" />
            <span className="hidden md:inline text-xs">Search brands, budgets…</span>
          </button>

          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-jade-50 border border-jade-100 px-3 py-1.5 text-xs font-semibold text-jade-700 hover:bg-jade-100 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Shopper
          </button>

          <Link
            href="/wishlist"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-ink/80 hover:border-stone-300 hover:text-terracotta-600 transition"
            aria-label="Wishlist"
          >
            <Heart className="h-4 w-4" />
            {wishlistIds.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta-600 px-1 text-[10px] font-bold text-white tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                if (!notifOpen && unreadCount > 0) {
                  markNotificationsRead();
                }
              }}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-ink/80 hover:border-stone-300 transition"
              aria-label="Notifications"
              aria-expanded={notifOpen}
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-jade-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink">
                    Shopping Alerts
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slateMuted hover:text-ink"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="py-4 text-xs text-slateMuted">
                    {user
                      ? "No new alerts yet. Follow brands or set price targets on products."
                      : "Sign in to receive price-drop and followed-brand alerts."}
                  </p>
                ) : (
                  <div className="mt-2 max-h-72 space-y-2 overflow-y-auto">
                    {notifications.slice(0, 6).map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-xl border border-stone-100 p-2.5 hover:bg-stone-50 transition"
                      >
                        <p className="text-xs font-semibold text-ink">{n.title}</p>
                        <p className="mt-0.5 text-[11px] text-slateMuted">{n.body}</p>
                        <p className="mt-1 text-[10px] text-stone-400">
                          {formatRelativeTime(n.createdAt)}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-stone-300 transition"
          >
            <User className="h-4 w-4" />
            <span className="hidden md:inline">
              {user ? user.name.split(" ")[0] : "Sign In"}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-ink lg:hidden"
            aria-label="Toggle mobile menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Unified Search Bar */}
      {searchOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-3 sm:px-6">
          <form onSubmit={submitSearch} className="mx-auto flex max-w-4xl items-center gap-2">
            <Search className="h-4 w-4 text-slateMuted shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Try "Find women's stitched dresses under Rs. 4,000" or "sneakers under Rs. 6,000"`}
              className="w-full bg-transparent text-sm text-ink placeholder:text-stone-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-jade-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-jade-700 transition shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-4 lg:hidden">
          <form onSubmit={submitSearch} className="mb-4 flex items-center gap-2 rounded-xl border border-stone-200 px-3 py-2">
            <Search className="h-4 w-4 text-slateMuted" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search products, brands, budgets..."
              className="w-full text-sm focus:outline-none"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            {[
              ...NAV_LINKS,
              { href: "/categories", label: "Categories" },
              { href: "/trending", label: "Trending Now" },
              { href: "/price-drops", label: "Price Drops" },
              { href: "/ending-soon", label: "Ending Soon" },
              { href: "/budget", label: "Under Budget" },
              { href: "/best-value", label: "Best Value" },
              { href: "/exclusive", label: "Exclusive Offers" },
              { href: "/assistant", label: "AI Assistant" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-stone-200/80 px-3 py-2 text-xs font-semibold text-ink hover:bg-stone-50"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
