import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function BudgetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const maxRaw = typeof sp.maxPrice === "string" ? Number(sp.maxPrice) : 4000;
  const maxPrice = Number.isFinite(maxRaw) && maxRaw > 0 ? maxRaw : 4000;

  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    maxPrice,
    sort: "best_value" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Under Your Budget"
      subtitle="Pick a Rupee ceiling or enter a custom max price to surface the strongest verified Pakistani finds within budget."
      initialFilters={initialFilters}
      initialResult={initialResult}
      showBudgetPresets
    />
  );
}
