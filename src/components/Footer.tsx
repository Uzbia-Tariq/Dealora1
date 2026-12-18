import React from "react";
import Link from "next/link";
import { CATEGORY_TREE } from "@/data/categories";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-stone-200 bg-ink text-stone-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-jade-600 font-serif text-base font-bold text-white">
                D
              </span>
              <span className="text-lg font-extrabold tracking-tight text-white">DEALORA</span>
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
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Discovery</h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/deals" className="hover:text-white">Today&apos;s Deals</Link></li>
              <li><Link href="/sales" className="hover:text-white">Active Sales</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-white">New Arrivals</Link></li>
              <li><Link href="/trending" className="hover:text-white">Trending Now</Link></li>
              <li><Link href="/price-drops" className="hover:text-white">Biggest Price Drops</Link></li>
              <li><Link href="/ending-soon" className="hover:text-white">Ending Soon</Link></li>
              <li><Link href="/budget" className="hover:text-white">Under Your Budget</Link></li>
              <li><Link href="/best-value" className="hover:text-white">Best Value</Link></li>
              <li><Link href="/exclusive" className="hover:text-white">Exclusive Offers</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Categories</h4>
            <ul className="mt-3 space-y-2 text-xs">
              {CATEGORY_TREE.map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/categories/${cat.slug}`} className="hover:text-white">
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Intelligence &amp; Trust
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li><Link href="/brands" className="hover:text-white">All Pakistani Brands</Link></li>
              <li><Link href="/assistant" className="hover:text-white">AI Shopping Assistant</Link></li>
              <li><Link href="/wishlist" className="hover:text-white">Wishlist &amp; Price Alerts</Link></li>
              <li><Link href="/account" className="hover:text-white">Account &amp; Followed Brands</Link></li>
              <li><Link href="/admin" className="hover:text-emerald-300">Live Sync &amp; Verification Ops</Link></li>
            </ul>
            <p className="mt-4 text-[11px] leading-relaxed text-stone-500">
              Every listing links to its official retailer source and displays verification status
              and last synchronization timestamp. Expired offers are automatically retired from
              active discovery.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-stone-800 pt-6 text-xs text-stone-500 sm:flex-row sm:items-center">
          <p>© 2026 DEALORA — Pakistan&apos;s Complete Shopping Intelligence Platform.</p>
          <p>Every brand. Every offer. One destination.</p>
        </div>
      </div>
    </footer>
  );
}
