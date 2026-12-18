import React from "react";
import { BrandsDirectoryClient } from "@/components/BrandsDirectoryClient";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function BrandsPage() {
  const store = await repoGetCatalogSnapshot();
  const offerCounts: Record<string, number> = {};
  const productCounts: Record<string, number> = {};

  for (const b of store.brands) {
    offerCounts[b.slug] = store.offers.filter(
      (o) => o.brandSlug === b.slug && o.verificationStatus === "verified"
    ).length;
    productCounts[b.slug] = store.products.filter(
      (p) => p.brandSlug === b.slug && p.verificationStatus !== "expired"
    ).length;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="border-b border-stone-200 pb-6">
        <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
          Retailer Directory
        </span>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          All Pakistani Brands &amp; Retailers
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slateMuted">
          Every supported Pakistani retail brand with source feed health, synchronization cadence,
          and verified active promotions.
        </p>
      </div>

      <BrandsDirectoryClient
        brands={store.brands}
        offerCounts={offerCounts}
        productCounts={productCounts}
      />
    </div>
  );
}
