import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PriceDropsPage() {
  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    onSaleOnly: true,
    sort: "biggest_drop" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Biggest Genuine Price Drops"
      subtitle="Ranked by verified Rupee reduction compared against tracked historical pricing — never inflated fake markdowns."
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
