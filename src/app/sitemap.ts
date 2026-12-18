import type { MetadataRoute } from "next";
import { BRANDS } from "@/data/brands";
import { CATEGORY_TREE } from "@/data/categories";
import { PRODUCTS } from "@/data/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://dealora.pk";
  const staticRoutes = [
    "",
    "/explore",
    "/deals",
    "/sales",
    "/new-arrivals",
    "/trending",
    "/price-drops",
    "/ending-soon",
    "/budget",
    "/best-value",
    "/exclusive",
    "/brands",
    "/categories",
    "/assistant",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${base}${route}`,
    changeFrequency: "hourly",
    priority: route === "" ? 1.0 : 0.8,
  }));

  for (const cat of CATEGORY_TREE) {
    entries.push({
      url: `${base}/categories/${cat.slug}`,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  for (const brand of BRANDS) {
    entries.push({
      url: `${base}/brands/${brand.slug}`,
      changeFrequency: "hourly",
      priority: 0.8,
    });
  }

  for (const prod of PRODUCTS) {
    entries.push({
      url: `${base}/products/${prod.id}`,
      changeFrequency: "daily",
      priority: 0.6,
    });
  }

  return entries;
}
