"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShieldCheck, AlertCircle, Sparkles, TrendingDown, Clock } from "lucide-react";
import { useDealora } from "@/components/DealoraProvider";
import { ProductVisual } from "@/components/ProductVisual";
import {
  deriveLiveLabels,
  formatExpiryCountdown,
  formatPkr,
  verificationBadgeMeta,
} from "@/lib/format";
import { EnrichedProduct } from "@/lib/search/catalogQuery";

export function ProductCard({ product }: { product: EnrichedProduct }) {
  const { wishlistIds, toggleWishlist } = useDealora();
  const [feedback, setFeedback] = useState<string | null>(null);
  const isSaved = wishlistIds.includes(product.id);

  const liveLabels = deriveLiveLabels(product);
  const primarySignal =
    liveLabels.find((l) => l === "Price Dropped" || l === "Ending Soon" || l === "New Arrival") ??
    null;
  const countdown = formatExpiryCountdown(product.expiresAt);
  const verMeta = verificationBadgeMeta(product.verificationStatus);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await toggleWishlist(product.id);
    if (!res.ok && res.error) {
      setFeedback("Sign in to save");
      setTimeout(() => setFeedback(null), 2200);
    }
  };

  return (
    <article className="editorial-card editorial-card-hover group flex h-full flex-col overflow-hidden p-2.5">
      <div className="relative">
        <Link href={`/products/${product.id}`} className="block">
          <ProductVisual product={product} />
        </Link>

        {/* Top-right wishlist button */}
        <button
          type="button"
          onClick={handleSave}
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
          className={`absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 ${isSaved
              ? "border-terracotta-600 bg-terracotta-600 text-white shadow-sm scale-105"
              : "border-white/70 bg-white/85 text-ink/75 hover:bg-white hover:text-terracotta-600 hover:scale-105"
            }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
        </button>

        {/* Bottom-left Discount Badge */}
        {product.discountPercent > 0 && (
          <span className="absolute bottom-2.5 left-2.5 z-20 rounded-full bg-terracotta-600 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-white shadow-sm tabular-nums">
            -{product.discountPercent}%
          </span>
        )}

        {/* Bottom-right AI Deal Score pill */}
        <span
          title={product.dealScore.explanation}
          className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#111214]/88 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white shadow-sm backdrop-blur-md tabular-nums"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#D4AE5E]" />
          {product.dealScore.total}
        </span>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between px-1.5 pt-3 pb-1.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-medium text-slateMuted">
              {product.imageLabel.split("·").pop()?.trim() || product.categorySlug}
            </span>
            {primarySignal && (
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${primarySignal === "Price Dropped"
                    ? "bg-jade-50 text-jade-700"
                    : primarySignal === "Ending Soon"
                      ? "bg-terracotta-50 text-terracotta-700"
                      : "bg-amberWarm-50 text-amberWarm-600"
                  }`}
              >
                {primarySignal === "Price Dropped" && <TrendingDown className="h-2.5 w-2.5" />}
                {primarySignal === "Ending Soon" && <Clock className="h-2.5 w-2.5" />}
                {primarySignal === "New Arrival" && <Sparkles className="h-2.5 w-2.5" />}
                {primarySignal === "Price Dropped"
                  ? "Drop"
                  : primarySignal === "Ending Soon"
                    ? "Ending"
                    : "New"}
              </span>
            )}
          </div>

          <Link href={`/products/${product.id}`} className="mt-1.5 block">
            <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-ink group-hover:text-jade-600 transition-colors">
              {product.title}
            </h3>
          </Link>

          {feedback && (
            <p className="mt-1 text-[10px] font-semibold text-terracotta-600">{feedback}</p>
          )}
        </div>

        {/* Price + Single-Line Verification Footer */}
        <div className="mt-3 border-t border-[#F0EDE6] pt-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="text-[15px] font-bold tracking-tight text-ink tabular-nums">
                {formatPkr(product.currentPricePkr)}
              </span>
              {product.originalPricePkr > product.currentPricePkr && (
                <span className="text-[11px] text-stone-400 line-through tabular-nums">
                  {formatPkr(product.originalPricePkr)}
                </span>
              )}
            </div>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10.5px]">
            <span
              title={verMeta.detail}
              className={`inline-flex items-center gap-1 font-medium ${verMeta.tone === "emerald"
                  ? "text-jade-700"
                  : verMeta.tone === "red"
                    ? "text-terracotta-700"
                    : "text-amberWarm-600"
                }`}
            >
              {verMeta.tone === "emerald" ? (
                <ShieldCheck className="h-3 w-3" />
              ) : (
                <AlertCircle className="h-3 w-3" />
              )}
              {verMeta.label}
            </span>
            {countdown && countdown !== "Expired" ? (
              <span className="font-mono text-[10px] font-medium text-terracotta-700 tabular-nums">
                {countdown}
              </span>
            ) : (
              <span className="text-stone-400">
                {product.availability === "low_stock" ? "Low stock" : "In stock"}
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
