import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, ExternalLink, RefreshCw, ShieldCheck, Sparkles, TrendingDown } from "lucide-react";
import { OFFER_TYPE_CATALOG } from "@/data/categories";
import { FollowBrandButton } from "@/components/FollowBrandButton";
import { ProductCard } from "@/components/ProductCard";
import { formatExpiryCountdown, formatRelativeTime, formatTimestampLabel } from "@/lib/format";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function BrandIntelligencePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await repoGetCatalogSnapshot();
  const brand = store.brands.find((b) => b.slug === slug);
  if (!brand) notFound();

  const brandOffers = store.offers.filter(
    (o) => o.brandSlug === brand.slug && o.verificationStatus !== "expired"
  );
  const activeSales = brandOffers.filter((o) => o.isFeaturedSale);

  const latestProducts = queryProducts(
    store.products,
    store.offers,
    { brand: brand.slug, sort: "newest", pageSize: 8 },
    store.analytics
  ).items;

  const newArrivals = latestProducts.filter((p) => p.isNewArrival);
  const popularProducts = queryProducts(
    store.products,
    store.offers,
    { brand: brand.slug, sort: "trending", pageSize: 4 },
    store.analytics
  ).items;
  const priceDrops = queryProducts(
    store.products,
    store.offers,
    { brand: brand.slug, sort: "biggest_drop", pageSize: 4 },
    store.analytics
  ).items.filter((p) => p.priceDropPkr > 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-12">
      {/* Brand Header Card */}
      <section className="editorial-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl font-serif text-2xl font-bold text-white shadow-sm"
              style={{ backgroundColor: brand.accentHex }}
            >
              {brand.monogram}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-3xl font-bold text-ink">{brand.name}</h1>
                <span className="rounded-full bg-jade-50 px-2.5 py-0.5 text-[11px] font-bold text-jade-700">
                  {brand.verificationRate}% Verified
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-ink/80">{brand.tagline}</p>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slateMuted">
                {brand.description}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {brand.categories.map((cat) => (
                  <Link
                    key={cat}
                    href={`/categories/${cat}`}
                    className="rounded-lg border border-stone-200 bg-ivory px-2.5 py-1 text-[11px] font-semibold text-ink capitalize hover:border-jade-600"
                  >
                    {cat.replace(/-/g, " ")}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 md:items-end shrink-0">
            <FollowBrandButton brandSlug={brand.slug} brandName={brand.name} />
            <a
              href={brand.officialWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-stone-50"
            >
              Official Storefront <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <div className="text-[11px] text-slateMuted md:text-right">
              <p className="inline-flex items-center gap-1 font-medium text-ink">
                <RefreshCw className="h-3 w-3 text-jade-600" />
                Last synced: {formatTimestampLabel(brand.lastSyncedAt)}
              </p>
              <p>Refresh cadence: every {brand.refreshIntervalMinutes} min</p>
            </div>
          </div>
        </div>
      </section>

      {/* Current Sales & Active Promotions */}
      <section>
        <h2 className="font-serif text-2xl font-bold text-ink">
          Current Sales &amp; Active Promotions ({brandOffers.length})
        </h2>
        <p className="mt-1 text-xs text-slateMuted">
          {activeSales.length} featured sale campaign(s) · Only verified or transparently labeled
          promotions are displayed.
        </p>

        {brandOffers.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-6 text-xs text-slateMuted">
            No active promotional campaigns detected for {brand.name} during the latest sync.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {brandOffers.map((offer) => {
              const countdown = formatExpiryCountdown(offer.expiresAt);
              return (
                <div key={offer.id} className="editorial-card p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-jade-50 px-2.5 py-0.5 text-[11px] font-bold text-jade-700">
                      {OFFER_TYPE_CATALOG[offer.offerType].label}
                    </span>
                    {countdown && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-terracotta-700">
                        <Clock className="h-3.5 w-3.5" /> {countdown}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-ink">{offer.title}</h3>
                  <p className="mt-1 text-xs text-slateMuted">{offer.summary}</p>
                  {offer.promoCode && (
                    <p className="mt-2 inline-block rounded-lg border border-dashed border-jade-600 bg-jade-50 px-2.5 py-1 text-xs font-bold text-jade-800">
                      Voucher Code: {offer.promoCode}
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-stone-500">
                    <strong>Terms:</strong> {offer.conditions}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-jade-700 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {offer.verificationStatus.replace(/_/g, " ")} ·{" "}
                      {formatRelativeTime(offer.lastVerifiedAt)}
                    </span>
                    <a
                      href={offer.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-ink hover:text-jade-700"
                    >
                      Source URL <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Price-Drop Opportunities */}
      {priceDrops.length > 0 && (
        <section>
          <div className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-jade-600" />
            <h2 className="font-serif text-2xl font-bold text-ink">Price-Drop Opportunities</h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {priceDrops.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amberWarm-600" />
            <h2 className="font-serif text-2xl font-bold text-ink">New Arrivals</h2>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {newArrivals.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </section>
      )}

      {/* Popular & Latest Products */}
      <section>
        <h2 className="font-serif text-2xl font-bold text-ink">
          Latest &amp; Popular Products from {brand.name}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(popularProducts.length ? popularProducts : latestProducts).map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </section>
    </div>
  );
}
