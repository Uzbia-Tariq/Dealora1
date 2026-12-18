import { NextRequest, NextResponse } from "next/server";
import { computeDealScore, computePriceDropAmount } from "@/lib/dealScore";
import {
  recordProductView,
  repoGetAnalyticsMap,
  repoGetBrands,
  repoGetOffers,
  repoGetProductById,
  repoGetProducts,
} from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const product = await repoGetProductById(id);
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  await recordProductView(product.id);
  const [analytics, offers, brands, allProducts] = await Promise.all([
    repoGetAnalyticsMap(),
    repoGetOffers(),
    repoGetBrands(),
    product.comparableGroupId ? repoGetProducts() : Promise.resolve([]),
  ]);

  const stats = analytics[product.id] ?? { views: 0, saves: 0 };
  const linkedOffer = product.offerId
    ? offers.find((o) => o.id === product.offerId)
    : undefined;
  const brand = brands.find((b) => b.slug === product.brandSlug);

  const comparableItems = product.comparableGroupId
    ? allProducts
        .filter(
          (p) =>
            p.comparableGroupId === product.comparableGroupId &&
            p.id !== product.id &&
            p.verificationStatus !== "expired"
        )
        .map((p) => ({
          ...p,
          dealScore: computeDealScore(p),
        }))
    : [];

  return NextResponse.json({
    product: {
      ...product,
      dealScore: computeDealScore(product, stats.views, stats.saves),
      priceDropPkr: computePriceDropAmount(product),
    },
    linkedOffer,
    brand,
    comparableItems,
  });
}
