"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BellRing, Heart, Trash2 } from "lucide-react";
import { useDealora } from "@/components/DealoraProvider";
import { ProductCard } from "@/components/ProductCard";
import { formatPkr } from "@/lib/format";
import { EnrichedProduct } from "@/lib/search/catalogQuery";
import { PriceAlert } from "@/types/dealora";

export default function WishlistPage() {
  const { user, wishlistIds, loadingSession } = useDealora();
  const [products, setProducts] = useState<EnrichedProduct[]>([]);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [prodRes, alertRes] = await Promise.all([
          fetch("/api/products?pageSize=48", { cache: "no-store" }),
          fetch("/api/user/alerts", { cache: "no-store" }),
        ]);
        if (prodRes.ok) {
          const pData = await prodRes.json();
          setProducts(pData.items ?? []);
        }
        if (alertRes.ok) {
          const aData = await alertRes.json();
          setAlerts(aData.alerts ?? []);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [wishlistIds, user]);

  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  const deleteAlert = async (alertId: string) => {
    await fetch("/api/user/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_alert", alertId }),
    });
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-10">
      <div className="border-b border-stone-200 pb-6">
        <h1 className="font-serif text-3xl font-bold text-ink">Wishlist &amp; Price Alerts</h1>
        <p className="mt-1 text-sm text-slateMuted">
          Track saved Pakistani finds and get alerted automatically when prices drop below your
          target.
        </p>
      </div>

      {!loadingSession && !user ? (
        <div className="editorial-card p-8 text-center">
          <Heart className="mx-auto h-8 w-8 text-terracotta-600" />
          <h2 className="mt-3 text-lg font-bold text-ink">Sign in to view your wishlist</h2>
          <p className="mt-1 text-xs text-slateMuted">
            Use the one-click Demo Shopper login or create your own DEALORA account.
          </p>
          <Link
            href="/account"
            className="mt-4 inline-block rounded-xl bg-jade-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-jade-700"
          >
            Go to Account Sign In
          </Link>
        </div>
      ) : loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-white/70" />
      ) : (
        <>
          <section>
            <h2 className="text-lg font-bold text-ink">Saved Items ({savedProducts.length})</h2>
            {savedProducts.length === 0 ? (
              <p className="mt-3 text-xs text-slateMuted">
                Your wishlist is empty. Tap the heart icon on any product in{" "}
                <Link href="/explore" className="font-bold text-jade-700 underline">
                  Explore
                </Link>{" "}
                to save it here.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {savedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </section>

          <section className="editorial-card p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-ink">
              <BellRing className="h-4 w-4 text-jade-600" /> Active Price Alerts ({alerts.length})
            </h2>
            {alerts.length === 0 ? (
              <p className="mt-2 text-xs text-slateMuted">
                Open any product page to set a target Rupee price alert.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-stone-100">
                {alerts.map((al) => {
                  const prod = products.find((p) => p.id === al.productId);
                  return (
                    <div
                      key={al.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                    >
                      <div>
                        <Link
                          href={`/products/${al.productId}`}
                          className="font-bold text-ink hover:text-jade-700"
                        >
                          {prod ? `${prod.brandName} — ${prod.title}` : al.productId}
                        </Link>
                        <p className="text-slateMuted">
                          Target: <strong>{formatPkr(al.targetPricePkr)}</strong>
                          {prod ? ` · Current: ${formatPkr(prod.currentPricePkr)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            al.triggered
                              ? "bg-jade-50 text-jade-700"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          {al.triggered ? "Target Met" : "Monitoring"}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteAlert(al.id)}
                          className="text-stone-400 hover:text-terracotta-600"
                          aria-label="Delete alert"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
