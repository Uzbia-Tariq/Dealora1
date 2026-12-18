import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Clock,
  ExternalLink,
  Scale,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";
import { getSubcategoryName, OFFER_TYPE_CATALOG } from "@/data/categories";
import { PriceHistoryChart, ProductDetailActions } from "@/components/ProductDetailClient";
import { ProductVisual } from "@/components/ProductVisual";
import { computeDealScore, computeHistoricalAverage, computePriceDropAmount } from "@/lib/dealScore";
import {
  dataOriginMeta,
  formatExpiryCountdown,
  formatPkr,
  formatRelativeTime,
  formatTimestampLabel,
  verificationBadgeMeta,
} from "@/lib/format";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const store = await repoGetCatalogSnapshot();
  const product = store.products.find((p) => p.id === id || p.slug === id);
  if (!product) notFound();

  const stats = store.analytics[product.id] ?? { views: 0, saves: 0 };
  const dealScore = computeDealScore(product, stats.views, stats.saves);
  const avgPrice = computeHistoricalAverage(product);
  const dropAmt = computePriceDropAmount(product);
  const linkedOffer = product.offerId
    ? store.offers.find((o) => o.id === product.offerId)
    : undefined;
  const brand = store.brands.find((b) => b.slug === product.brandSlug);
  const verMeta = verificationBadgeMeta(product.verificationStatus);
  const countdown = formatExpiryCountdown(product.expiresAt);

  const comparable = product.comparableGroupId
    ? store.products
        .filter(
          (p) =>
            p.comparableGroupId === product.comparableGroupId &&
            p.verificationStatus !== "expired"
        )
        .map((p) => ({ ...p, score: computeDealScore(p).total }))
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slateMuted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Discovery
      </Link>

      {/* Main Product Hero */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="editorial-card p-5">
            <ProductVisual product={product} />
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-ivory p-3">
                <p className="text-[11px] text-slateMuted">SKU</p>
                <p className="font-bold text-ink">{product.sku}</p>
              </div>
              <div className="rounded-xl bg-ivory p-3">
                <p className="text-[11px] text-slateMuted">Category</p>
                <p className="font-bold text-ink capitalize">
                  {product.categorySlug} · {getSubcategoryName(product.categorySlug, product.subcategorySlug)}
                </p>
              </div>
              {product.attributes.fabricOrMaterial && (
                <div className="rounded-xl bg-ivory p-3">
                  <p className="text-[11px] text-slateMuted">Fabric / Material</p>
                  <p className="font-bold text-ink">{product.attributes.fabricOrMaterial}</p>
                </div>
              )}
              {product.attributes.color && (
                <div className="rounded-xl bg-ivory p-3">
                  <p className="text-[11px] text-slateMuted">Color</p>
                  <p className="font-bold text-ink">{product.attributes.color}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="editorial-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link
                href={`/brands/${product.brandSlug}`}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-jade-700 hover:underline"
              >
                {brand?.name ?? product.brandName} · Brand Intelligence →
              </Link>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                  verMeta.tone === "emerald"
                    ? "bg-jade-50 text-jade-700"
                    : verMeta.tone === "red"
                      ? "bg-terracotta-50 text-terracotta-700"
                      : "bg-amberWarm-50 text-amberWarm-600"
                }`}
              >
                {verMeta.tone === "emerald" ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5" />
                )}
                {verMeta.label}
              </span>
            </div>

            <div>
              <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
                {product.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slateMuted">{product.description}</p>
            </div>

            <div className="flex flex-wrap items-baseline gap-4 border-y border-stone-100 py-4">
              <span className="text-3xl font-extrabold text-ink tabular-nums">
                {formatPkr(product.currentPricePkr)}
              </span>
              {product.originalPricePkr > product.currentPricePkr && (
                <>
                  <span className="text-base text-slateMuted line-through tabular-nums">
                    {formatPkr(product.originalPricePkr)}
                  </span>
                  <span className="rounded-full bg-terracotta-600 px-3 py-0.5 text-xs font-bold text-white">
                    Save {formatPkr(dropAmt)} ({product.discountPercent}% off)
                  </span>
                </>
              )}
              {countdown && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-700">
                  <Clock className="h-3.5 w-3.5" /> {countdown}
                </span>
              )}
            </div>

            <ProductDetailActions
              productId={product.id}
              currentPricePkr={product.currentPricePkr}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
              <a
                href={product.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-5 py-2.5 font-bold text-white hover:bg-stone-800 transition"
              >
                Visit Official {product.brandName} Page <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="text-slateMuted">
                Last verified {formatRelativeTime(product.lastVerifiedAt)} (
                {formatTimestampLabel(product.lastVerifiedAt)})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Intelligence Grid: Price History + Deal Score + Offer Trust */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Price History */}
        <div className="editorial-card p-5 lg:col-span-1">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <TrendingDown className="h-4 w-4 text-jade-600" /> Price History
            </h2>
            <span className="text-[11px] font-semibold text-slateMuted tabular-nums">
              Avg: {formatPkr(avgPrice)}
            </span>
          </div>
          <div className="mt-4">
            <PriceHistoryChart history={product.priceHistory} />
          </div>
        </div>

        {/* Transparent Deal Score Breakdown */}
        <div className="editorial-card p-5 lg:col-span-1">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <h2 className="text-sm font-bold text-ink">Transparent Deal Score</h2>
            <span className="rounded-full bg-ink px-3 py-0.5 text-xs font-bold text-white tabular-nums">
              {dealScore.total} / 100
            </span>
          </div>
          <p className="mt-3 text-xs text-slateMuted">{dealScore.explanation}</p>
          <div className="mt-4 space-y-3 text-xs">
            {[
              { label: "Discount Depth", val: dealScore.discountDepthScore, max: 30 },
              { label: "vs Historical Avg", val: dealScore.historicalValueScore, max: 30 },
              { label: "Verification & Freshness", val: dealScore.verificationTrustScore, max: 20 },
              { label: "Demand & Stock Availability", val: dealScore.demandAndStockScore, max: 20 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between font-medium">
                  <span>{row.label}</span>
                  <span className="tabular-nums font-bold">
                    {row.val}/{row.max}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className="h-full rounded-full bg-jade-600"
                    style={{ width: `${(row.val / row.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Offer Verification & Conditions */}
        <div className="editorial-card p-5 lg:col-span-1">
          <div className="border-b border-stone-100 pb-3">
            <h2 className="text-sm font-bold text-ink">Offer Verification &amp; Trust</h2>
          </div>
          <dl className="mt-3 space-y-2.5 text-xs">
            <div className="flex justify-between gap-3">
              <dt className="text-slateMuted">Source Brand</dt>
              <dd className="font-semibold text-ink">{product.brandName}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slateMuted">Data Provenance</dt>
              <dd className="font-semibold text-ink">{dataOriginMeta(product.dataOrigin).label}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slateMuted">Verification State</dt>
              <dd className="font-semibold text-jade-700">{verMeta.label}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slateMuted">Discovered</dt>
              <dd className="font-medium text-ink">{formatTimestampLabel(product.discoveredAt)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slateMuted">Last Verified</dt>
              <dd className="font-medium text-ink">{formatTimestampLabel(product.lastVerifiedAt)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slateMuted">Expiration</dt>
              <dd className="font-medium text-ink">
                {product.expiresAt ? formatTimestampLabel(product.expiresAt) : "Not specified by retailer"}
              </dd>
            </div>
            {linkedOffer && (
              <>
                <div className="flex justify-between gap-3">
                  <dt className="text-slateMuted">Offer Type</dt>
                  <dd className="font-semibold text-ink">
                    {OFFER_TYPE_CATALOG[linkedOffer.offerType].label}
                  </dd>
                </div>
                {linkedOffer.promoCode && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-slateMuted">Voucher Code</dt>
                    <dd className="font-bold text-jade-700">{linkedOffer.promoCode}</dd>
                  </div>
                )}
                <div className="rounded-xl bg-ivory p-3 text-[11px] text-stone-600">
                  <strong className="text-ink">Conditions:</strong> {linkedOffer.conditions}
                </div>
              </>
            )}
          </dl>
        </div>
      </div>

      {/* Cross-Retailer Price Comparison */}
      {comparable.length > 1 && (
        <section className="editorial-card p-6">
          <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
            <Scale className="h-4 w-4 text-jade-600" />
            <h2 className="font-serif text-xl font-bold text-ink">
              Price &amp; Value Comparison Across Pakistani Brands
            </h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 text-slateMuted">
                  <th className="py-2 pr-4">Brand</th>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4">Current Price</th>
                  <th className="py-2 pr-4">Discount</th>
                  <th className="py-2 pr-4">Deal Score</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {comparable.map((c) => (
                  <tr key={c.id} className={c.id === product.id ? "bg-jade-50/40" : ""}>
                    <td className="py-3 pr-4 font-bold text-ink">{c.brandName}</td>
                    <td className="py-3 pr-4 text-ink">
                      {c.title}
                      {c.id === product.id && (
                        <span className="ml-2 rounded bg-ink px-1.5 py-0.5 text-[10px] text-white">
                          Viewing
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 font-bold text-ink tabular-nums">
                      {formatPkr(c.currentPricePkr)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-terracotta-600">
                      -{c.discountPercent}%
                    </td>
                    <td className="py-3 pr-4 font-bold tabular-nums">{c.score}/100</td>
                    <td className="py-3">
                      <Link
                        href={`/products/${c.id}`}
                        className="font-bold text-jade-700 hover:underline"
                      >
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
