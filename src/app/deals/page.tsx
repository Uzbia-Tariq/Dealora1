import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function DealsPage() {
  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    onSaleOnly: true,
    verification: "verified" as const,
    sort: "best_value" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Today's Verified Deals"
      subtitle="Every currently active, source-verified discount, flash drop, BOGO, and bundle across Pakistan."
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
