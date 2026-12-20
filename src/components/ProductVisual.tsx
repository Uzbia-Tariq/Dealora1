"use client";

import React, { useId } from "react";
import { ProductRecord } from "@/types/dealora";

export function ProductVisual({
  product,
  compact = false,
}: {
  product: Pick<
    ProductRecord,
    "brandName" | "title" | "imageUrl" | "imagePalette" | "imageLabel" | "categorySlug" | "subcategorySlug"
  >;
  compact?: boolean;
}) {
  const { bg, accent, pattern } = product.imagePalette;
  const patternId = `pv-${useId().replace(/:/g, "")}`;

  if (product.imageUrl) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl border border-[#E5E1D8]/80 ${
          compact ? "aspect-[4/5]" : "aspect-[3/4]"
        } bg-[#F0EDE6] select-none`}
      >
        <img
          src={product.imageUrl}
          alt={product.title}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        {/* Subtle top/bottom editorial vignette for crisp legibility */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/15 to-transparent opacity-60" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/28 via-black/6 to-transparent opacity-70" />

        <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-ink shadow-sm backdrop-blur-md">
          {product.brandName}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[#E5E1D8] ${
        compact ? "aspect-[4/5]" : "aspect-[3/4]"
      } flex flex-col justify-between p-4 select-none`}
      style={{ backgroundColor: bg }}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        xmlns="http://www.w3.org/2000/svg"
      >
        {pattern === "weave" && (
          <defs>
            <pattern id={patternId} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M0 10 H20 M10 0 V20" stroke={accent} strokeWidth="0.9" fill="none" />
            </pattern>
          </defs>
        )}
        {pattern === "stripe" && (
          <defs>
            <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <line x1="0" y1="0" x2="0" y2="16" stroke={accent} strokeWidth="1.2" />
            </pattern>
          </defs>
        )}
        {pattern === "geometric" && (
          <defs>
            <pattern id={patternId} width="28" height="28" patternUnits="userSpaceOnUse">
              <polygon points="14,2 26,14 14,26 2,14" stroke={accent} strokeWidth="0.9" fill="none" />
            </pattern>
          </defs>
        )}
        {pattern === "botanical" && (
          <defs>
            <pattern id={patternId} width="32" height="32" patternUnits="userSpaceOnUse">
              <circle cx="16" cy="16" r="10" stroke={accent} strokeWidth="0.8" fill="none" />
              <circle cx="16" cy="16" r="3" fill={accent} fillOpacity="0.35" />
            </pattern>
          </defs>
        )}
        {pattern === "minimal" && (
          <defs>
            <pattern id={patternId} width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1.2" fill={accent} />
            </pattern>
          </defs>
        )}
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span
          className="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] uppercase bg-white/90 backdrop-blur-sm border border-black/5"
          style={{ color: accent }}
        >
          {product.brandName}
        </span>
      </div>

      <div className="relative z-10 my-auto flex items-center justify-center">
        <div
          className="flex h-16 w-16 items-center justify-center rounded-2xl border bg-white/85 shadow-sm backdrop-blur-sm"
          style={{ borderColor: `${accent}33` }}
        >
          <span className="font-serif text-xl font-bold tracking-tight" style={{ color: accent }}>
            {product.brandName.slice(0, 2).toUpperCase()}
          </span>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-md bg-white/85 px-2 py-0.5 text-[10px] font-medium text-ink/80 backdrop-blur-sm">
          {product.imageLabel}
        </span>
      </div>
    </div>
  );
}
