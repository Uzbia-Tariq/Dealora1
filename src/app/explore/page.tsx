import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";
import { SearchFilters } from "@/types/dealora";

export const dynamic = "force-dynamic";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const num = (k: string) => {
    const v = str(k);
    return v && !Number.isNaN(Number(v)) ? Number(v) : undefined;
  };

  const initialFilters: Partial<SearchFilters> = {
    q: str("q"),
    category: str("category"),
    subcategory: str("subcategory"),
    brand: str("brand"),
    maxPrice: num("maxPrice"),
    minPrice: num("minPrice"),
    sort: (str("sort") as SearchFilters["sort"]) ?? "best_value",
    pageSize: 12,
  };

  const store = await repoGetCatalogSnapshot();
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Explore Pakistan's Shopping Universe"
      subtitle="Search naturally by budget, brand, category, or promotion type across verified Pakistani retailers."
      initialFilters={initialFilters}
      initialResult={initialResult}
      showBudgetPresets
    />
  );
}
