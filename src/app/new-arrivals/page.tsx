import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function NewArrivalsPage() {
  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    newArrivalsOnly: true,
    sort: "newest" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="New Arrivals & Fresh Collections"
      subtitle="Recently launched Pakistani seasonal collections, luxury pret capsules, streetwear drops, and skincare edits."
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
