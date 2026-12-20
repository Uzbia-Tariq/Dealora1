"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { BRANDS } from "@/data/brands";
import { CATEGORY_TREE, OFFER_TYPE_CATALOG } from "@/data/categories";
import { ProductCard } from "@/components/ProductCard";
import type { ProductQueryResult } from "@/lib/search/catalogQuery";
import {
  AvailabilityStatus,
  GenderTarget,
  OfferCategoryType,
  SearchFilters,
  VerificationStatus,
} from "@/types/dealora";

interface CatalogExplorerProps {
  title: string;
  subtitle: string;
  initialFilters?: Partial<SearchFilters>;
  initialResult: ProductQueryResult;
  showBudgetPresets?: boolean;
}

const BUDGET_PRESETS = [2500, 4000, 6000, 10000];

export function CatalogExplorer({
  title,
  subtitle,
  initialFilters = {},
  initialResult,
  showBudgetPresets = false,
}: CatalogExplorerProps) {
  const [filters, setFilters] = useState<SearchFilters>({
    sort: "best_value",
    page: 1,
    pageSize: 12,
    ...initialFilters,
  });
  const [queryInput, setQueryInput] = useState(initialFilters.q ?? "");
  const [result, setResult] = useState<ProductQueryResult>(initialResult);
  const [loading, setLoading] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const fetchProducts = useCallback(async (nextFilters: SearchFilters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (nextFilters.q) params.set("q", nextFilters.q);
      if (nextFilters.category) params.set("category", nextFilters.category);
      if (nextFilters.subcategory) params.set("subcategory", nextFilters.subcategory);
      if (nextFilters.brand) params.set("brand", nextFilters.brand);
      if (nextFilters.gender && nextFilters.gender !== "all") params.set("gender", nextFilters.gender);
      if (nextFilters.minPrice) params.set("minPrice", String(nextFilters.minPrice));
      if (nextFilters.maxPrice) params.set("maxPrice", String(nextFilters.maxPrice));
      if (nextFilters.minDiscount) params.set("minDiscount", String(nextFilters.minDiscount));
      if (nextFilters.offerType && nextFilters.offerType !== "all") params.set("offerType", nextFilters.offerType);
      if (nextFilters.availability && nextFilters.availability !== "all")
        params.set("availability", nextFilters.availability);
      if (nextFilters.minDealScore) params.set("minDealScore", String(nextFilters.minDealScore));
      if (nextFilters.newArrivalsOnly) params.set("newArrivalsOnly", "true");
      if (nextFilters.onSaleOnly) params.set("onSaleOnly", "true");
      if (nextFilters.expiringWithinDays)
        params.set("expiringWithinDays", String(nextFilters.expiringWithinDays));
      if (nextFilters.verification && nextFilters.verification !== "all")
        params.set("verification", nextFilters.verification);
      if (nextFilters.sort) params.set("sort", nextFilters.sort);
      params.set("page", String(nextFilters.page ?? 1));
      params.set("pageSize", String(nextFilters.pageSize ?? 12));

      const res = await fetch(`/api/products?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as ProductQueryResult;
        setResult(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const updateFilters = (patch: Partial<SearchFilters>) => {
    const next: SearchFilters = {
      ...filters,
      ...patch,
      page: patch.page ?? 1,
    };
    setFilters(next);
    fetchProducts(next);
  };

  const resetAll = () => {
    setQueryInput("");
    const base: SearchFilters = {
      sort: initialFilters.sort ?? "best_value",
      page: 1,
      pageSize: 12,
      newArrivalsOnly: initialFilters.newArrivalsOnly,
      onSaleOnly: initialFilters.onSaleOnly,
      expiringWithinDays: initialFilters.expiringWithinDays,
    };
    setFilters(base);
    fetchProducts(base);
  };

  useEffect(() => {
    setResult(initialResult);
  }, [initialResult]);

  const selectedCategoryObj = CATEGORY_TREE.find((c) => c.slug === filters.category);

  const filterFormContent = (
    <div className="space-y-5 text-xs">
      {/* Category */}
      <div>
        <label className="block font-bold uppercase tracking-wider text-stone-500">
          Category
        </label>
        <select
          value={filters.category ?? ""}
          onChange={(e) =>
            updateFilters({ category: e.target.value || undefined, subcategory: undefined })
          }
          className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink"
        >
          <option value="">All Categories</option>
          {CATEGORY_TREE.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {/* Subcategory */}
      {selectedCategoryObj && (
        <div>
          <label className="block font-bold uppercase tracking-wider text-stone-500">
            Subcategory
          </label>
          <select
            value={filters.subcategory ?? ""}
            onChange={(e) => updateFilters({ subcategory: e.target.value || undefined })}
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink"
          >
            <option value="">All Subcategories</option>
            {selectedCategoryObj.subcategories.map((sub) => (
              <option key={sub.slug} value={sub.slug}>
                {sub.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Brand */}
      <div>
        <label className="block font-bold uppercase tracking-wider text-stone-500">
          Brand / Retailer
        </label>
        <select
          value={filters.brand ?? ""}
          onChange={(e) => updateFilters({ brand: e.target.value || undefined })}
          className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink"
        >
          <option value="">All Pakistani Brands</option>
          {BRANDS.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Gender */}
      <div>
        <label className="block font-bold uppercase tracking-wider text-stone-500">Gender</label>
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {(["all", "women", "men", "kids"] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => updateFilters({ gender: g as GenderTarget | "all" })}
              className={`rounded-lg border px-2.5 py-1.5 font-medium capitalize transition ${
                (filters.gender ?? "all") === g
                  ? "border-ink bg-ink text-white"
                  : "border-stone-200 bg-white text-ink hover:bg-stone-50"
              }`}
            >
              {g === "all" ? "All" : g}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <label className="block font-bold uppercase tracking-wider text-stone-500">
          Price Range (Rs.)
        </label>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min Rs."
            value={filters.minPrice ?? ""}
            onChange={(e) =>
              updateFilters({ minPrice: e.target.value ? Number(e.target.value) : undefined })
            }
            className="w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
          />
          <input
            type="number"
            min={0}
            placeholder="Max Rs."
            value={filters.maxPrice ?? ""}
            onChange={(e) =>
              updateFilters({ maxPrice: e.target.value ? Number(e.target.value) : undefined })
            }
            className="w-full rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
          />
        </div>
      </div>

      {/* Discount Percentage & Deal Score */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-bold uppercase tracking-wider text-stone-500">
            Min Discount
          </label>
          <select
            value={filters.minDiscount ?? 0}
            onChange={(e) =>
              updateFilters({ minDiscount: Number(e.target.value) || undefined })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs"
          >
            <option value={0}>Any</option>
            <option value={15}>15%+</option>
            <option value={25}>25%+</option>
            <option value={30}>30%+</option>
            <option value={40}>40%+</option>
            <option value={50}>50%+</option>
          </select>
        </div>
        <div>
          <label className="block font-bold uppercase tracking-wider text-stone-500">
            Deal Score
          </label>
          <select
            value={filters.minDealScore ?? 0}
            onChange={(e) =>
              updateFilters({ minDealScore: Number(e.target.value) || undefined })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs"
          >
            <option value={0}>Any Score</option>
            <option value={50}>50+</option>
            <option value={65}>65+ (Strong)</option>
            <option value={80}>80+ (Top Value)</option>
          </select>
        </div>
      </div>

      {/* Offer Type (All 24 Categories) */}
      <div>
        <label className="block font-bold uppercase tracking-wider text-stone-500">
          Offer Type
        </label>
        <select
          value={filters.offerType ?? "all"}
          onChange={(e) =>
            updateFilters({ offerType: e.target.value as OfferCategoryType | "all" })
          }
          className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-ink"
        >
          <option value="all">All 24 Offer Types</option>
          {Object.values(OFFER_TYPE_CATALOG).map((ot) => (
            <option key={ot.id} value={ot.id}>
              {ot.label}
            </option>
          ))}
        </select>
      </div>

      {/* Availability & Expiration */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block font-bold uppercase tracking-wider text-stone-500">
            Availability
          </label>
          <select
            value={filters.availability ?? "all"}
            onChange={(e) =>
              updateFilters({ availability: e.target.value as AvailabilityStatus | "all" })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-2 py-2 text-xs"
          >
            <option value="all">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="returning_soon">Returning Soon</option>
          </select>
        </div>
        <div>
          <label className="block font-bold uppercase tracking-wider text-stone-500">
            Expiring
          </label>
          <select
            value={filters.expiringWithinDays ?? 0}
            onChange={(e) =>
              updateFilters({ expiringWithinDays: Number(e.target.value) || undefined })
            }
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-2 py-2 text-xs"
          >
            <option value={0}>Any Time</option>
            <option value={1}>Within 24h</option>
            <option value={3}>Within 3 Days</option>
            <option value={7}>Within 7 Days</option>
          </select>
        </div>
      </div>

      {/* Verification Status */}
      <div>
        <label className="block font-bold uppercase tracking-wider text-stone-500">
          Verification Status
        </label>
        <select
          value={filters.verification ?? "all"}
          onChange={(e) =>
            updateFilters({ verification: e.target.value as VerificationStatus | "all" })
          }
          className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs"
        >
          <option value="all">All Active (Excludes Expired)</option>
          <option value="verified">Verified Only</option>
          <option value="unverified">Unverified</option>
          <option value="unable_to_verify">Unable to Verify</option>
        </select>
      </div>

      {/* Toggles */}
      <div className="space-y-2 pt-1">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(filters.onSaleOnly)}
            onChange={(e) => updateFilters({ onSaleOnly: e.target.checked })}
            className="rounded border-stone-300 text-jade-600 focus:ring-jade-600"
          />
          <span className="font-medium text-ink">On Sale / Active Promo Only</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(filters.newArrivalsOnly)}
            onChange={(e) => updateFilters({ newArrivalsOnly: e.target.checked })}
            className="rounded border-stone-300 text-jade-600 focus:ring-jade-600"
          />
          <span className="font-medium text-ink">New Arrivals Only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetAll}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white py-2 text-xs font-semibold text-ink hover:bg-stone-50"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Page Header */}
      <div className="border-b border-stone-200 pb-6">
        <h1 className="font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slateMuted">{subtitle}</p>

        {/* Budget Quick Presets (for /budget or any explorer) */}
        {showBudgetPresets && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink">Quick PKR Budgets:</span>
            {BUDGET_PRESETS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => updateFilters({ maxPrice: amt })}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition tabular-nums ${
                  filters.maxPrice === amt
                    ? "bg-jade-600 text-white"
                    : "border border-stone-200 bg-white text-ink hover:border-jade-600"
                }`}
              >
                Under Rs. {amt.toLocaleString("en-PK")}
              </button>
            ))}
          </div>
        )}

        {/* Unified NL Search + Sort Bar */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateFilters({ q: queryInput.trim() || undefined });
            }}
            className="flex flex-1 items-center gap-2 rounded-2xl border border-stone-200 bg-white px-4 py-2 shadow-sm focus-within:border-jade-600"
          >
            <Search className="h-4 w-4 text-slateMuted shrink-0" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={`Try "Find women's stitched dresses under Rs. 4,000" or "sneakers under Rs. 6,000"`}
              className="w-full bg-transparent text-sm text-ink placeholder:text-stone-400 focus:outline-none"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => {
                  setQueryInput("");
                  updateFilters({ q: undefined });
                }}
                className="text-stone-400 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className="rounded-xl bg-jade-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-jade-700 transition shrink-0"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </button>

            <select
              aria-label="Sort results"
              value={filters.sort ?? "best_value"}
              onChange={(e) =>
                updateFilters({ sort: e.target.value as SearchFilters["sort"] })
              }
              className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink"
            >
              <option value="best_value">Sort: Best Value (Deal Score)</option>
              <option value="biggest_drop">Sort: Biggest Price Drop</option>
              <option value="trending">Sort: Trending Now</option>
              <option value="price_asc">Sort: Price Low to High</option>
              <option value="price_desc">Sort: Price High to Low</option>
              <option value="newest">Sort: Newest Indexed</option>
              <option value="ending_soon">Sort: Ending Soon</option>
            </select>
          </div>
        </div>

        {/* Natural-Language Query Interpretation Banner */}
        {result.parsedIntent && result.parsedIntent.pills.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-jade-100 bg-jade-50/70 px-3.5 py-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-jade-800">
              <Sparkles className="h-3.5 w-3.5" />
              {result.parsedIntent.intentSummary}:
            </span>
            {result.parsedIntent.pills.map((pill, i) => (
              <span
                key={`${pill.key}-${i}`}
                className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-jade-700 border border-jade-200"
              >
                {pill.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Layout */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-2xl border border-stone-200/80 bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-stone-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-ink">
                Refine Discovery
              </span>
              <span className="text-[11px] font-medium text-slateMuted tabular-nums">
                {result.total} results
              </span>
            </div>
            {filterFormContent}
          </div>
        </aside>

        {/* Results Grid */}
        <section className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-slateMuted">
            <span className="tabular-nums">
              Showing {result.items.length} of {result.total} verified listings
            </span>
            <span className="tabular-nums">
              Page {result.page} of {result.totalPages}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, idx) => (
                <div
                  key={idx}
                  className="h-80 animate-pulse rounded-2xl border border-stone-200 bg-white/60"
                />
              ))}
            </div>
          ) : result.items.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center">
              <h3 className="text-base font-bold text-ink">No matching verified items</h3>
              <p className="mt-1.5 text-xs text-slateMuted">
                Try adjusting your PKR budget range, brand filter, or clearing active toggles.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-4 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {result.items.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {result.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={result.page <= 1}
                onClick={() => updateFilters({ page: result.page - 1 })}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  onClick={() => updateFilters({ page: pNum })}
                  className={`h-8 w-8 rounded-xl text-xs font-semibold tabular-nums ${
                    pNum === result.page
                      ? "bg-ink text-white"
                      : "border border-stone-200 bg-white text-ink hover:bg-stone-50"
                  }`}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                disabled={result.page >= result.totalPages}
                onClick={() => updateFilters({ page: result.page + 1 })}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 lg:hidden">
          <div className="h-full w-full max-w-sm overflow-y-auto bg-ivory p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
              <span className="text-sm font-bold text-ink">Filters ({result.total})</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="rounded-lg p-1 text-ink hover:bg-stone-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterFormContent}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="mt-5 w-full rounded-xl bg-jade-600 py-2.5 text-xs font-semibold text-white"
            >
              Show {result.total} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
