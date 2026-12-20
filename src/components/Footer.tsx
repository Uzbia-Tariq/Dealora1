import React from "react";
import Link from "next/link";
import { CATEGORY_TREE } from "@/data/categories";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/10 bg-[#0C0D10] text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#0B5D47] ring-1 ring-white/15">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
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
              <div className="leading-none">
                <span className="block font-serif text-[20px] font-semibold tracking-[0.09em] text-white leading-none">
                  DEALORA
                </span>
                <span className="mt-1 block text-[8px] font-semibold uppercase tracking-[0.26em] text-[#D4AE5E] leading-none">
                  Shopping Intelligence
                </span>
              </div>
            </div>
            <p className="text-sm font-medium text-white">
              Everything worth shopping. All in one place.
            </p>
            <p className="text-xs leading-relaxed text-stone-400">
              Discover more. Spend smarter. Every Pakistani brand, verified sale, new arrival, and
              transparent price comparison — unified in one shopping intelligence destination.
            </p>
          </div>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4AE5E]">
              Discovery
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              <li><Link href="/deals" className="hover:text-white transition">Today&apos;s Deals</Link></li>
              <li><Link href="/sales" className="hover:text-white transition">Active Sales</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-white transition">New Arrivals</Link></li>
              <li><Link href="/trending" className="hover:text-white transition">Trending Now</Link></li>
              <li><Link href="/price-drops" className="hover:text-white transition">Biggest Price Drops</Link></li>
              <li><Link href="/ending-soon" className="hover:text-white transition">Ending Soon</Link></li>
              <li><Link href="/budget" className="hover:text-white transition">Under Your Budget</Link></li>
              <li><Link href="/best-value" className="hover:text-white transition">Best Value</Link></li>
              <li><Link href="/exclusive" className="hover:text-white transition">Exclusive Offers</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4AE5E]">
              Categories
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              {CATEGORY_TREE.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/categories/${cat.slug}`} className="hover:text-white transition">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4AE5E]">
              Intelligence &amp; Trust
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-stone-400">
              <li><Link href="/brands" className="hover:text-white transition">All Pakistani Brands</Link></li>
              <li><Link href="/assistant" className="hover:text-white transition">AI Shopping Assistant</Link></li>
              <li><Link href="/wishlist" className="hover:text-white transition">Wishlist &amp; Price Alerts</Link></li>
              <li><Link href="/account" className="hover:text-white transition">Account &amp; Followed Brands</Link></li>
              <li><Link href="/admin" className="hover:text-[#D4AE5E] transition">Live Sync &amp; Verification Ops</Link></li>
            </ul>
            <p className="mt-5 text-[11px] leading-relaxed text-stone-500">
              Every listing links to its official retailer source with verification status and sync
              timestamps. Expired offers are auto-retired from discovery.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center">
          <p>© 2026 DEALORA — Pakistan&apos;s Complete Shopping Intelligence Platform.</p>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-stone-500">
            Every brand · Every offer · One destination
          </p>
        </div>
      </div>
    </footer>
  );
}
