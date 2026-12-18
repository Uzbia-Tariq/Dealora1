import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function TrendingPage() {
  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    sort: "trending" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Trending Now Across Pakistan"
      subtitle="Ranked dynamically using real platform shopper interest, product views, and wishlist saves."
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
