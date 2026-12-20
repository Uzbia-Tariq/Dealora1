"use client";

import React, { useEffect, useRef, useState } from "react";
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
import { AnimatePresence, motion } from "framer-motion";
import { CATEGORY_TREE } from "@/data/categories";
import { useDealora } from "@/components/DealoraProvider";
import { formatRelativeTime } from "@/lib/format";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/deals", label: "Deals" },
  { href: "/sales", label: "Sales" },
  { href: "/new-arrivals", label: "New" },
  { href: "/brands", label: "Brands" },
];

/**
 * Crisp geometric vector monogram + balanced wordmark lockup (never squishes or wraps).
 */
function DealoraLogoMark() {
  return (
    <Link
      href="/"
      className="group inline-flex shrink-0 items-center gap-3 whitespace-nowrap focus:outline-none"
      aria-label="DEALORA Home"
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#0B5D47] shadow-[0_2px_10px_-2px_rgba(11,93,71,0.45)] ring-1 ring-[#084736]/30 transition-transform duration-300 group-hover:scale-[1.04]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Minimalist luxury arch + diamond D monogram */}
          <path
            d="M5.5 4.5H12.2C16.5 4.5 19.5 7.6 19.5 12C19.5 16.4 16.5 19.5 12.2 19.5H5.5V4.5Z"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M11.6 8.2L14.8 12L11.6 15.8L8.4 12L11.6 8.2Z"
            fill="#D4AE5E"
          />
        </svg>
      </span>
      <span className="flex flex-col justify-center leading-none">
        <span className="font-serif text-[20px] font-semibold tracking-[0.09em] text-[#111214] leading-none">
          DEALORA
        </span>
        <span className="mt-1 hidden text-[8px] font-semibold uppercase tracking-[0.26em] text-[#5A5D63] leading-none sm:block">
          Shopping Intelligence
        </span>
      </span>
    </Link>
  );
}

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
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setNotifOpen(false);
        setMegaOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/explore?q=${encodeURIComponent(searchText.trim())}`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E5E1D8] bg-[#F7F6F2]/92 backdrop-blur-xl">
      {/* Top Announcement / Intelligence Bar — strictly aligned to max-w-7xl */}
      <div className="bg-[#0C0D10] text-stone-200 border-b border-white/[0.06]">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 text-[11px]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D4AE5E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4AE5E] animate-pulse" />
              Live Intelligence
            </span>
            <span className="hidden h-3 w-px shrink-0 bg-white/20 sm:inline-block" aria-hidden="true" />
            <p className="hidden truncate text-[11px] font-normal text-stone-300 sm:block">
              Verified Pakistani brand pricing, sales &amp; genuine drops
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 text-[11px] font-medium whitespace-nowrap">
            <Link
              href="/price-drops"
              className="text-stone-300 hover:text-white transition"
            >
              Price Drops
            </Link>
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <Link
              href="/ending-soon"
              className="hidden sm:inline text-stone-300 hover:text-white transition"
            >
              Ending Soon
            </Link>
            <span className="hidden sm:inline-block h-3 w-px bg-white/15" aria-hidden="true" />
            <Link
              href="/admin"
              className="font-semibold text-[#D4AE5E] hover:text-[#E8D4A2] transition"
            >
              Sync &amp; Ops
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header Row — Balanced 3-zone grid/flex, ZERO wrapping */}
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Crisp Logo Lockup */}
        <DealoraLogoMark />

        {/* Center: Clean Single-Line Navigation */}
        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-1 rounded-full border border-[#E5E1D8]/90 bg-white/65 p-1 shadow-[0_1px_2px_rgba(17,18,20,0.03)] backdrop-blur-md"
        >
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? "bg-[#111214] text-white shadow-sm"
                    : "text-[#111214]/75 hover:bg-[#F0EDE6] hover:text-[#111214]"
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
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                pathname.startsWith("/categories")
                  ? "bg-[#111214] text-white shadow-sm"
                  : "text-[#111214]/75 hover:bg-[#F0EDE6] hover:text-[#111214]"
              }`}
            >
              Categories
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  megaOpen ? "rotate-180" : ""
                }`}
              />
            </Link>

            <AnimatePresence>
              {megaOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.18 }}
                  className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[680px] z-50"
                >
                  <div className="rounded-2xl border border-[#E5E1D8] bg-white p-6 shadow-[0_24px_54px_-16px_rgba(17,18,20,0.2)] grid grid-cols-3 gap-6">
                    {CATEGORY_TREE.map((cat) => (
                      <div key={cat.slug}>
                        <Link
                          href={`/categories/${cat.slug}`}
                          onClick={() => setMegaOpen(false)}
                          className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#0B5D47] hover:underline"
                        >
                          {cat.name}
                        </Link>
                        <ul className="mt-2.5 space-y-1.5">
                          {cat.subcategories.slice(0, 6).map((sub) => (
                            <li key={sub.slug}>
                              <Link
                                href={`/explore?category=${cat.slug}&subcategory=${sub.slug}`}
                                onClick={() => setMegaOpen(false)}
                                className="text-xs text-[#5A5D63] hover:text-[#111214] transition"
                              >
                                {sub.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Right: Structured, Single-Line, Equal-Height Action Cluster */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Search Trigger (never wraps) */}
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-expanded={searchOpen}
            aria-label="Open smart search"
            className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#DDD7CB] bg-white px-3 text-xs font-medium text-[#5A5D63] transition hover:border-[#111214]/35 hover:text-[#111214]"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden xl:inline-flex items-center rounded border border-[#E5E1D8] bg-[#F7F6F2] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#5A5D63]">
              ⌘K
            </kbd>
          </button>

          {/* Primary AI Action Pill (single line, crisp) */}
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="hidden sm:inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0B5D47] px-3.5 text-xs font-semibold text-white shadow-[0_2px_10px_-2px_rgba(11,93,71,0.4)] transition hover:bg-[#084736]"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E8D4A2]" />
            <span>AI Shopper</span>
          </button>

          {/* Subtle Divider */}
          <span
            className="hidden sm:inline-block mx-0.5 h-5 w-px shrink-0 bg-[#DDD7CB]"
            aria-hidden="true"
          />

          {/* Compact Icon Group (Wishlist + Notifications) */}
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/wishlist"
              className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD7CB] bg-white text-[#111214]/80 transition hover:border-[#C84B24] hover:text-[#C84B24]"
              aria-label="Wishlist"
            >
              <Heart className="h-4 w-4" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C84B24] px-1 text-[10px] font-bold text-white tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  if (!notifOpen && unreadCount > 0) {
                    markNotificationsRead();
                  }
                }}
                className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD7CB] bg-white text-[#111214]/80 transition hover:border-[#111214]/35 hover:text-[#111214]"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0B5D47] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-full mt-2.5 w-80 rounded-2xl border border-[#E5E1D8] bg-white p-4 shadow-[0_24px_50px_-14px_rgba(17,18,20,0.2)] z-50"
                  >
                    <div className="flex items-center justify-between border-b border-[#F0EDE6] pb-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#111214]">
                        Shopping Alerts
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-xs text-[#5A5D63] hover:text-[#111214]"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-xs text-[#5A5D63] leading-relaxed">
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
                            className="block rounded-xl border border-[#F0EDE6] p-2.5 hover:bg-[#F7F6F2] transition"
                          >
                            <p className="text-xs font-semibold text-[#111214]">{n.title}</p>
                            <p className="mt-0.5 text-[11px] text-[#5A5D63]">{n.body}</p>
                            <p className="mt-1 text-[10px] text-stone-400">
                              {formatRelativeTime(n.createdAt)}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Account Pill (single line, matched height) */}
          <Link
            href="/account"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#111214] bg-white px-3.5 text-xs font-semibold text-[#111214] transition hover:bg-[#111214] hover:text-white"
          >
            <User className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">
              {user ? user.name.split(" ")[0] : "Sign In"}
            </span>
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD7CB] bg-white text-[#111214] lg:hidden"
            aria-label="Toggle mobile menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Unified Search Bar */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-[#E5E1D8] bg-white"
          >
            <form
              onSubmit={submitSearch}
              className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6"
            >
              <Search className="h-4 w-4 shrink-0 text-[#0B5D47]" />
              <input
                type="text"
                autoFocus
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={`Ask naturally: "Find women's stitched dresses under Rs. 4,000" or "sneakers under Rs. 6,000"`}
                className="w-full bg-transparent text-sm text-[#111214] placeholder:text-stone-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="hidden sm:inline-flex shrink-0 items-center rounded-full border border-[#E5E1D8] px-2.5 py-1 font-mono text-[10px] font-semibold text-[#5A5D63] hover:bg-[#F7F6F2]"
              >
                ESC
              </button>
              <button
                type="submit"
                className="shrink-0 whitespace-nowrap rounded-full bg-[#111214] px-5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0B5D47]"
              >
                Search
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-[#E5E1D8] bg-white px-4 py-4 lg:hidden"
          >
            <form
              onSubmit={submitSearch}
              className="mb-4 flex items-center gap-2 rounded-full border border-[#DDD7CB] px-4 py-2"
            >
              <Search className="h-4 w-4 shrink-0 text-[#5A5D63]" />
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
                  className="rounded-xl border border-[#E5E1D8] px-3 py-2 text-xs font-semibold text-[#111214] hover:bg-[#F7F6F2]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
