import React from "react";
import Link from "next/link";
import { CreditCard, ShieldCheck, Ticket } from "lucide-react";
import { OFFER_TYPE_CATALOG } from "@/data/categories";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { formatRelativeTime } from "@/lib/format";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ExclusivePage() {
  const store = await repoGetCatalogSnapshot();
  const exclusiveOffers = store.offers.filter(
    (o) =>
      o.verificationStatus !== "expired" &&
      (o.isExclusive ||
        ["bank_card_offer", "wallet_promo", "promo_code", "exclusive_online", "new_customer", "loyalty_membership"].includes(
          o.offerType
        ))
  );

  const initialFilters = {
    onSaleOnly: true,
    sort: "best_value" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <div>
      <section className="border-b border-stone-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
            Codes, Banks &amp; Online Exclusives
          </span>
          <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
            Exclusive Offers, Bank Cards &amp; Vouchers
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slateMuted">
            Verified voucher codes, HBL/Meezan card offers, SadaPay/NayaPay wallet promos, and
            online-only promotions across Pakistan.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {exclusiveOffers.map((offer) => {
              const meta = OFFER_TYPE_CATALOG[offer.offerType];
              return (
                <div key={offer.id} className="editorial-card flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-ink px-2.5 py-0.5 text-xs font-bold text-white">
                        {offer.sourceBrand}
                      </span>
                      <span className="rounded-md bg-amberWarm-50 px-2 py-0.5 text-[11px] font-semibold text-amberWarm-600">
                        {meta.label}
                      </span>
                    </div>
                    <h2 className="mt-3 text-sm font-bold text-ink">{offer.title}</h2>
                    <p className="mt-1 text-xs text-slateMuted">{offer.summary}</p>

                    {offer.promoCode && (
                      <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-dashed border-jade-600 bg-jade-50 px-3 py-1.5 text-xs font-bold text-jade-800">
                        <Ticket className="h-3.5 w-3.5" />
                        Code: {offer.promoCode}
                      </div>
                    )}
                    {offer.bankOrWalletPartner && (
                      <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-ink">
                        <CreditCard className="h-3.5 w-3.5 text-jade-700" />
                        Partner: {offer.bankOrWalletPartner}
                      </div>
                    )}
                    <p className="mt-2.5 text-[11px] text-stone-500">{offer.conditions}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-medium text-jade-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {offer.verificationStatus === "verified"
                        ? `Verified ${formatRelativeTime(offer.lastVerifiedAt)}`
                        : offer.verificationStatus.replace(/_/g, " ")}
                    </span>
                    <Link
                      href={`/brands/${offer.brandSlug}`}
                      className="font-bold text-ink hover:text-jade-700"
                    >
                      View Brand →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CatalogExplorer
        title="Products Eligible for Exclusive Offers"
        subtitle="Explore items covered by online exclusives, bank promos, or checkout vouchers."
        initialFilters={initialFilters}
        initialResult={initialResult}
      />
    </div>
  );
}
