import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function BestValuePage() {
  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    minDealScore: 60,
    sort: "best_value" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Best Value — Ranked by Deal Score"
      subtitle="Transparent 0–100 Deal Intelligence combining discount depth, 90-day historical price value, verification freshness, and stock."
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
