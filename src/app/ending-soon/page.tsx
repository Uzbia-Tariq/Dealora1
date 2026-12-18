import React from "react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function EndingSoonPage() {
  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    expiringWithinDays: 7,
    sort: "ending_soon" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title="Ending Soon — Verified Expiration Windows"
      subtitle="Offers and flash markdowns with confirmed upcoming end timestamps. Expired items are automatically retired."
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
