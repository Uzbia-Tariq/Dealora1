import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/deals", "/sales", "/new-arrivals", "/trending", "/price-drops", "/ending-soon", "/budget", "/best-value", "/exclusive", "/brands", "/categories", "/products", "/assistant"],
        disallow: ["/admin", "/account", "/wishlist", "/api/"],
      },
    ],
  };
}
