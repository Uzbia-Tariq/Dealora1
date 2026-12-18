"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShieldCheck, AlertCircle, Clock, Sparkles, TrendingDown } from "lucide-react";
import { OFFER_TYPE_CATALOG } from "@/data/categories";
import { useDealora } from "@/components/DealoraProvider";
import { ProductVisual } from "@/components/ProductVisual";
import {
  dataOriginMeta,
  deriveLiveLabels,
  formatExpiryCountdown,
  formatPkr,
  formatRelativeTime,
  verificationBadgeMeta,
} from "@/lib/format";
import { EnrichedProduct } from "@/lib/search/catalogQuery";

export function ProductCard({ product }: { product: EnrichedProduct }) {
  const { wishlistIds, toggleWishlist } = useDealora();
  const [feedback, setFeedback] = useState<string | null>(null);
  const isSaved = wishlistIds.includes(product.id);

  const liveLabels = deriveLiveLabels(product).slice(0, 2);
  const countdown = formatExpiryCountdown(product.expiresAt);
  const verMeta = verificationBadgeMeta(product.verificationStatus);
  const originMeta = dataOriginMeta(product.dataOrigin);
  const offerMeta = product.offerType ? OFFER_TYPE_CATALOG[product.offerType] : null;

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleWishlist(product.id);
    if (!res.ok && res.error) {
      setFeedback("Sign in via Account to save");
      setTimeout(() => setFeedback(null), 2400);
    }
  };

  return (
    <article className="editorial-card editorial-card-hover group flex flex-col justify-between p-3.5 relative">
      <div>
        <div className="relative">
          <Link href={`/products/${product.id}`} className="block">
            <ProductVisual product={product} />
          </Link>

          {/* Top-right wishlist button */}
          <button
            type="button"
            onClick={handleSave}
            aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
            className={`absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border transition ${
              isSaved
                ? "border-terracotta-600 bg-terracotta-600 text-white"
                : "border-stone-200 bg-white/90 text-ink/70 hover:text-terracotta-600"
            }`}
          >
            <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
          </button>

          {/* Discount or Deal Score pill */}
          <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5">
            {product.discountPercent > 0 && (
              <span className="rounded-full bg-terracotta-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm tabular-nums">
                -{product.discountPercent}%
              </span>
            )}
            <span
              title={product.dealScore.explanation}
              className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm tabular-nums"
            >
              Score {product.dealScore.total}
            </span>
          </div>
        </div>

        {feedback && (
          <p className="mt-1.5 text-[11px] font-medium text-terracotta-600">{feedback}</p>
        )}

        {/* Truth-backed labels */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {liveLabels.map((lbl) => (
            <span
              key={lbl}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                lbl === "Price Dropped"
                  ? "bg-jade-50 text-jade-700 border border-jade-100"
                  : lbl === "Ending Soon"
                    ? "bg-terracotta-50 text-terracotta-700 border border-terracotta-100"
                    : lbl === "New Arrival" || lbl === "Just Added"
                      ? "bg-amberWarm-50 text-amberWarm-600 border border-amber-200/70"
                      : "bg-stone-100 text-stone-700"
              }`}
            >
              {lbl === "Price Dropped" && <TrendingDown className="h-3 w-3" />}
              {lbl === "Ending Soon" && <Clock className="h-3 w-3" />}
              {lbl === "New Arrival" && <Sparkles className="h-3 w-3" />}
              {lbl}
            </span>
          ))}
          {offerMeta && (
            <span className="inline-flex items-center rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-medium text-stone-600">
              {offerMeta.shortLabel}
            </span>
          )}
        </div>

        {/* Title & Brand */}
        <div className="mt-2">
          <div className="flex items-center justify-between gap-2 text-xs text-slateMuted">
            <Link
              href={`/brands/${product.brandSlug}`}
              className="font-semibold text-ink/80 hover:text-jade-600 transition"
            >
              {product.brandName}
            </Link>
            <span className="text-[11px]">{formatRelativeTime(product.lastUpdatedAt)}</span>
          </div>
          <Link href={`/products/${product.id}`} className="mt-1 block">
            <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-ink group-hover:text-jade-700 transition">
              {product.title}
            </h3>
          </Link>
        </div>
      </div>

      {/* Pricing & Verification Footer */}
      <div className="mt-3 pt-3 border-t border-stone-100">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-ink tabular-nums">
              {formatPkr(product.currentPricePkr)}
            </span>
            {product.originalPricePkr > product.currentPricePkr && (
              <span className="text-xs text-slateMuted line-through tabular-nums">
                {formatPkr(product.originalPricePkr)}
              </span>
            )}
          </div>
          {product.availability === "returning_soon" ? (
            <span className="text-[11px] font-medium text-amberWarm-600">Returning Soon</span>
          ) : product.availability === "low_stock" ? (
            <span className="text-[11px] font-medium text-terracotta-600">Low Stock</span>
          ) : (
            <span className="text-[11px] font-medium text-jade-700">In Stock</span>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span
              title={verMeta.detail}
              className={`inline-flex items-center gap-1 font-medium ${
                verMeta.tone === "emerald"
                  ? "text-jade-700"
                  : verMeta.tone === "red"
                    ? "text-terracotta-700"
                    : "text-amberWarm-600"
              }`}
            >
              {verMeta.tone === "emerald" ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              {verMeta.label}
            </span>
            <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
              {originMeta.label}
            </span>
          </div>
          {countdown && (
            <span className="font-medium text-terracotta-700 tabular-nums">{countdown}</span>
          )}
        </div>
      </div>
    </article>
  );
}
