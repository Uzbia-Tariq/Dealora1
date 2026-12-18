import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CATEGORY_TREE } from "@/data/categories";
import { repoGetProducts } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const products = await repoGetProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="border-b border-stone-200 pb-6">
        <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
          Scalable Taxonomy
        </span>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink sm:text-4xl">
          Explore Shopping Categories
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slateMuted">
          Browse Pakistan&apos;s fashion, footwear, kids, beauty, bags &amp; accessories, and home
          lifestyle verticals — structured for rapid cross-brand discovery.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {CATEGORY_TREE.map((cat) => {
          const count = products.filter(
            (p) => p.categorySlug === cat.slug && p.verificationStatus !== "expired"
          ).length;

          return (
            <div key={cat.slug} className="editorial-card p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: cat.accentColor }}
                    />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slateMuted">
                      {cat.priority === "primary" ? "Priority Vertical" : "Expanded Vertical"} ·{" "}
                      {count} indexed items
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-2xl font-bold text-ink">{cat.name}</h2>
                  <p className="mt-1 text-xs text-slateMuted">{cat.description}</p>
                </div>
                <Link
                  href={`/categories/${cat.slug}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 shrink-0"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="mt-5 flex flex-wrap gap-1.5 border-t border-stone-100 pt-4">
                {cat.subcategories.map((sub) => (
                  <Link
                    key={sub.slug}
                    href={`/explore?category=${cat.slug}&subcategory=${sub.slug}`}
                    className="rounded-lg border border-stone-200 bg-ivory px-2.5 py-1 text-[11px] font-medium text-ink hover:border-jade-600 hover:text-jade-700 transition"
                  >
                    {sub.name}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
