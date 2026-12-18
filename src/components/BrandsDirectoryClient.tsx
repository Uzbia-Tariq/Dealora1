"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ExternalLink, Search, ShieldCheck } from "lucide-react";
import { CATEGORY_TREE } from "@/data/categories";
import { formatRelativeTime } from "@/lib/format";
import { BrandRecord } from "@/types/dealora";

export function BrandsDirectoryClient({
  brands,
  offerCounts,
  productCounts,
}: {
  brands: BrandRecord[];
  offerCounts: Record<string, number>;
  productCounts: Record<string, number>;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    return brands.filter((b) => {
      if (category !== "all" && !b.categories.includes(category)) return false;
      if (search.trim()) {
        const t = search.trim().toLowerCase();
        return (
          b.name.toLowerCase().includes(t) ||
          b.tagline.toLowerCase().includes(t) ||
          b.headquarters.toLowerCase().includes(t)
        );
      }
      return true;
    });
  }, [brands, search, category]);

  return (
    <div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2.5">
          <Search className="h-4 w-4 text-slateMuted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Pakistani retailers (e.g., Khaadi, Sapphire, Ndure, Bata)..."
            className="w-full bg-transparent text-sm text-ink focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-2xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-ink"
        >
          <option value="all">All Categories</option>
          {CATEGORY_TREE.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((b) => (
          <div key={b.slug} className="editorial-card editorial-card-hover flex flex-col justify-between p-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl font-serif text-base font-bold text-white shrink-0"
                    style={{ backgroundColor: b.accentHex }}
                  >
                    {b.monogram}
                  </span>
                  <div>
                    <Link href={`/brands/${b.slug}`} className="text-base font-bold text-ink hover:text-jade-700">
                      {b.name}
                    </Link>
                    <p className="text-[11px] text-slateMuted">
                      {b.headquarters} · Est. {b.foundedYear}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    b.connectorHealth === "healthy"
                      ? "bg-jade-50 text-jade-700"
                      : "bg-amberWarm-50 text-amberWarm-600"
                  }`}
                >
                  {b.connectorHealth === "healthy" ? "Live Sync" : "Degraded"}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slateMuted">{b.description}</p>

              <div className="mt-3 flex flex-wrap gap-1">
                {b.categories.map((cat) => (
                  <span
                    key={cat}
                    className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-700 capitalize"
                  >
                    {cat.replace(/-/g, " ")}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 border-t border-stone-100 pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-ink tabular-nums">
                  {offerCounts[b.slug] ?? 0} verified offers · {productCounts[b.slug] ?? 0} items
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-jade-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> {b.verificationRate}%
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px]">
                <span className="text-slateMuted">
                  Synced {formatRelativeTime(b.lastSyncedAt)} (every {b.refreshIntervalMinutes}m)
                </span>
                <div className="flex items-center gap-3">
                  <a
                    href={b.officialWebsite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slateMuted hover:text-ink"
                  >
                    Site <ExternalLink className="h-3 w-3" />
                  </a>
                  <Link href={`/brands/${b.slug}`} className="font-bold text-jade-700 hover:underline">
                    Intelligence →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
