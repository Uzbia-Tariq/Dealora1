import React from "react";
import Link from "next/link";
import { Clock, ExternalLink, ShieldCheck } from "lucide-react";
import { OFFER_TYPE_CATALOG } from "@/data/categories";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { formatExpiryCountdown, formatRelativeTime } from "@/lib/format";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const store = await repoGetCatalogSnapshot();
  const activeSales = store.offers.filter(
    (o) =>
      o.verificationStatus === "verified" &&
      (o.isFeaturedSale ||
        ["end_of_season", "mid_season", "clearance_sale", "flash_sale", "eid_sale", "ramadan_promo", "independence_day", "shopping_event"].includes(
          o.offerType
        ))
  );

  const initialFilters = { onSaleOnly: true, sort: "biggest_drop" as const, pageSize: 12 };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <div>
      {/* Active Brand-Wide Sales & Seasonal Campaigns */}
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
            Verified Campaigns
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
            Active Brand Sales &amp; Seasonal Events
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slateMuted">
            Ongoing End-of-Season, Mid-Season, Clearance, and Flash campaigns across Pakistani
            retailers — verified directly against official storefronts.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeSales.map((offer) => {
              const countdown = formatExpiryCountdown(offer.expiresAt);
              const meta = OFFER_TYPE_CATALOG[offer.offerType];
              return (
                <div key={offer.id} className="editorial-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-ink px-2.5 py-0.5 text-xs font-bold text-white">
                        {offer.sourceBrand}
                      </span>
                      <span className="rounded-md bg-jade-50 px-2 py-0.5 text-[11px] font-semibold text-jade-700">
                        {meta.label}
                      </span>
                    </div>
                    <h2 className="mt-3 text-base font-bold text-ink">{offer.title}</h2>
                    <p className="mt-1 text-xs text-slateMuted">{offer.summary}</p>
                    <p className="mt-2 text-[11px] text-stone-500">{offer.conditions}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-jade-700 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {formatRelativeTime(offer.lastVerifiedAt)}
                    </span>
                    {countdown && (
                      <span className="inline-flex items-center gap-1 font-semibold text-terracotta-700">
                        <Clock className="h-3 w-3" /> {countdown}
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      <Link href={`/brands/${offer.brandSlug}`} className="font-bold text-ink hover:text-jade-700">
                        Brand →
                      </Link>
                      <a href={offer.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-slateMuted hover:text-ink">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CatalogExplorer
        title="All Products on Sale"
        subtitle="Filter individual items included in active seasonal and brand-wide sales."
        initialFilters={initialFilters}
        initialResult={initialResult}
      />
    </div>
  );
}
