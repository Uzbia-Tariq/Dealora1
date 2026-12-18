import { NextRequest, NextResponse } from "next/server";
import { queryProducts } from "@/lib/search/catalogQuery";
import { repoGetAnalyticsMap, repoGetOffers, repoGetProducts } from "@/lib/store";
import { AvailabilityStatus, GenderTarget, OfferCategoryType, SearchFilters, VerificationStatus } from "@/types/dealora";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const [products, offers, analytics] = await Promise.all([
    repoGetProducts(),
    repoGetOffers(),
    repoGetAnalyticsMap(),
  ]);

  const num = (key: string): number | undefined => {
    const val = sp.get(key);
    if (!val) return undefined;
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const filters: SearchFilters = {
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    subcategory: sp.get("subcategory") ?? undefined,
    brand: sp.get("brand") ?? undefined,
    gender: (sp.get("gender") as GenderTarget | "all" | null) ?? undefined,
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    minDiscount: num("minDiscount"),
    offerType: (sp.get("offerType") as OfferCategoryType | "all" | null) ?? undefined,
    availability: (sp.get("availability") as AvailabilityStatus | "all" | null) ?? undefined,
    minDealScore: num("minDealScore"),
    newArrivalsOnly: sp.get("newArrivalsOnly") === "true",
    onSaleOnly: sp.get("onSaleOnly") === "true",
    expiringWithinDays: num("expiringWithinDays"),
    verification: (sp.get("verification") as VerificationStatus | "all" | null) ?? undefined,
    sort: (sp.get("sort") as SearchFilters["sort"] | null) ?? "best_value",
    page: num("page") ?? 1,
    pageSize: num("pageSize") ?? 12,
  };

  const result = queryProducts(products, offers, filters, analytics);
  return NextResponse.json(result);
}
