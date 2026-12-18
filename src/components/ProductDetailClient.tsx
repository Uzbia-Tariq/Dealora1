"use client";

import React, { useEffect, useState } from "react";
import { BellRing, Check, Heart } from "lucide-react";
import { useDealora } from "@/components/DealoraProvider";
import { formatPkr } from "@/lib/format";
import { PricePoint } from "@/types/dealora";

export function ProductDetailActions({
  productId,
  currentPricePkr,
}: {
  productId: string;
  currentPricePkr: number;
}) {
  const { user, wishlistIds, toggleWishlist } = useDealora();
  const isSaved = wishlistIds.includes(productId);
  const [targetPrice, setTargetPrice] = useState(Math.round(currentPricePkr * 0.85));
  const [msg, setMsg] = useState<string | null>(null);
  const [alertSaved, setAlertSaved] = useState(false);

  // Record product view for real Trending analytics
  useEffect(() => {
    fetch(`/api/products/${productId}`).catch(() => {});
  }, [productId]);

  const onSaveWishlist = async () => {
    const res = await toggleWishlist(productId);
    if (!res.ok) {
      setMsg("Please sign in on the Account page to save items.");
    } else {
      setMsg(isSaved ? "Removed from wishlist." : "Saved to wishlist.");
    }
    setTimeout(() => setMsg(null), 2800);
  };

  const onCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setMsg("Sign in on the Account page to set price alerts.");
      return;
    }
    const res = await fetch("/api/user/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_alert",
        productId,
        targetPricePkr: targetPrice,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setAlertSaved(true);
      setMsg(
        data.triggered
          ? `Target met! Current price ${formatPkr(currentPricePkr)} is already at or below your alert.`
          : `Price alert active for ${formatPkr(targetPrice)}.`
      );
    } else {
      setMsg(data.error || "Could not create alert.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={onSaveWishlist}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            isSaved
              ? "bg-terracotta-600 text-white"
              : "border border-stone-300 bg-white text-ink hover:border-terracotta-600"
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
          {isSaved ? "Saved in Wishlist" : "Save to Wishlist"}
        </button>
      </div>

      <form
        onSubmit={onCreateAlert}
        className="rounded-xl border border-stone-200 bg-ivory p-3.5 space-y-2"
      >
        <label className="flex items-center gap-1.5 text-xs font-bold text-ink">
          <BellRing className="h-3.5 w-3.5 text-jade-600" />
          Set Price Drop Alert (PKR)
        </label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={100}
            step={50}
            value={targetPrice}
            onChange={(e) => setTargetPrice(Number(e.target.value))}
            className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold tabular-nums"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-jade-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-jade-700 shrink-0"
          >
            {alertSaved ? <Check className="h-3.5 w-3.5" /> : null}
            Notify Me
          </button>
        </div>
      </form>

      {msg && <p className="text-xs font-medium text-jade-700">{msg}</p>}
    </div>
  );
}

export function PriceHistoryChart({ history }: { history: PricePoint[] }) {
  if (history.length === 0) return null;

  const prices = history.map((h) => h.pricePkr);
  const minP = Math.min(...prices);
  const maxP = Math.max(...prices);
  const span = Math.max(100, maxP - minP);

  const width = 480;
  const height = 140;
  const padX = 28;
  const padY = 20;

  const coords = history.map((pt, i) => {
    const x =
      history.length === 1
        ? width / 2
        : padX + (i / (history.length - 1)) * (width - padX * 2);
    const y = padY + ((maxP - pt.pricePkr) / span) * (height - padY * 2);
    return { x, y, pt };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
        <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="#E7E5E4" strokeDasharray="3 3" />
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="#E7E5E4"
          strokeDasharray="3 3"
        />
        {coords.length > 1 && (
          <polyline
            fill="none"
            stroke="#0D6E52"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polyline}
          />
        )}
        {coords.map((c, idx) => (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="5" fill="#0D6E52" stroke="#FFFFFF" strokeWidth="2" />
            <text
              x={c.x}
              y={c.y - 10}
              textAnchor="middle"
              className="fill-ink text-[10px] font-bold tabular-nums"
            >
              {formatPkr(c.pt.pricePkr)}
            </text>
            <text
              x={c.x}
              y={height - 3}
              textAnchor="middle"
              className="fill-stone-500 text-[9px]"
            >
              {c.pt.date}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-3 space-y-1.5 border-t border-stone-100 pt-3">
        {history.map((pt, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs">
            <span className="text-slateMuted">
              {pt.date} {pt.note ? `· ${pt.note}` : ""}
            </span>
            <span className="font-bold text-ink tabular-nums">{formatPkr(pt.pricePkr)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
