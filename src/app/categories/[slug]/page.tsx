import React from "react";
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "@/data/categories";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetCatalogSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) notFound();

  const store = await repoGetCatalogSnapshot();
  const initialFilters = {
    category: cat.slug,
    sort: "best_value" as const,
    pageSize: 12,
  };
  const initialResult = queryProducts(store.products, store.offers, initialFilters, store.analytics);

  return (
    <CatalogExplorer
      title={cat.name}
      subtitle={`${cat.description} Subcategories: ${cat.subcategories.map((s) => s.name).join(", ")}.`}
      initialFilters={initialFilters}
      initialResult={initialResult}
    />
  );
}
