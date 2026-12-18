import { computeDealScore, computePriceDropAmount } from "@/lib/dealScore";
import { parseNaturalLanguageQuery } from "@/lib/search/nlQueryParser";
import { BrandRecord, OfferRecord, ParsedSearchIntent, ProductRecord, SearchFilters } from "@/types/dealora";

export interface EnrichedProduct extends ProductRecord {
  dealScore: ReturnType<typeof computeDealScore>;
  priceDropPkr: number;
  linkedOffer?: OfferRecord;
}

export interface ProductQueryResult {
  items: EnrichedProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  parsedIntent: ParsedSearchIntent | null;
}

export function enrichProducts(
  products: ProductRecord[],
  offers: OfferRecord[],
  analyticsMap: Record<string, { views: number; saves: number }> = {}
): EnrichedProduct[] {
  const offerById = new Map(offers.map((o) => [o.id, o]));
  return products.map((product) => {
    const stats = analyticsMap[product.id] ?? { views: 0, saves: 0 };
    return {
      ...product,
      dealScore: computeDealScore(product, stats.views, stats.saves),
      priceDropPkr: computePriceDropAmount(product),
      linkedOffer: product.offerId ? offerById.get(product.offerId) : undefined,
    };
  });
}

export function queryProducts(
  products: ProductRecord[],
  offers: OfferRecord[],
  filters: SearchFilters,
  analyticsMap: Record<string, { views: number; saves: number }> = {},
  nowMs = new Date("2026-12-17T17:30:00.000Z").getTime()
): ProductQueryResult {
  const parsedIntent = filters.q ? parseNaturalLanguageQuery(filters.q) : null;

  // Merge explicit UI filters on top of NL-interpreted filters (explicit takes precedence)
  const effective: SearchFilters = {
    ...(parsedIntent?.interpretedFilters ?? {}),
    ...Object.fromEntries(
      Object.entries(filters).filter(([, v]) => v !== undefined && v !== "" && v !== "all")
    ),
  };

  let list = enrichProducts(products, offers, analyticsMap);

  // Never advertise expired offers in active discovery unless explicitly requested
  if (effective.verification && effective.verification !== "all") {
    list = list.filter((p) => p.verificationStatus === effective.verification);
  } else {
    list = list.filter((p) => p.verificationStatus !== "expired");
  }

  if (effective.category) {
    list = list.filter((p) => p.categorySlug === effective.category);
  }

  if (effective.subcategory) {
    list = list.filter((p) => p.subcategorySlug === effective.subcategory);
  }

  if (effective.brand) {
    const allowedBrands = effective.brand.split(",").map((b) => b.trim().toLowerCase());
    list = list.filter((p) => allowedBrands.includes(p.brandSlug.toLowerCase()));
  }

  if (effective.gender && effective.gender !== "all") {
    list = list.filter((p) => p.gender === effective.gender || p.gender === "unisex");
  }

  if (typeof effective.minPrice === "number") {
    list = list.filter((p) => p.currentPricePkr >= effective.minPrice!);
  }

  if (typeof effective.maxPrice === "number") {
    list = list.filter((p) => p.currentPricePkr <= effective.maxPrice!);
  }

  if (typeof effective.minDiscount === "number" && effective.minDiscount > 0) {
    list = list.filter((p) => p.discountPercent >= effective.minDiscount!);
  }

  if (effective.offerType && effective.offerType !== "all") {
    list = list.filter(
      (p) => p.offerType === effective.offerType || p.linkedOffer?.offerType === effective.offerType
    );
  }

  if (effective.availability && effective.availability !== "all") {
    list = list.filter((p) => p.availability === effective.availability);
  }

  if (typeof effective.minDealScore === "number" && effective.minDealScore > 0) {
    list = list.filter((p) => p.dealScore.total >= effective.minDealScore!);
  }

  if (effective.newArrivalsOnly) {
    list = list.filter((p) => p.isNewArrival);
  }

  if (effective.onSaleOnly) {
    list = list.filter((p) => p.discountPercent > 0 || Boolean(p.linkedOffer));
  }

  if (typeof effective.expiringWithinDays === "number" && effective.expiringWithinDays > 0) {
    const cutoff = nowMs + effective.expiringWithinDays * 24 * 60 * 60 * 1000;
    list = list.filter((p) => {
      if (!p.expiresAt) return false;
      const exp = new Date(p.expiresAt).getTime();
      return exp > nowMs && exp <= cutoff;
    });
  }

  // Remaining natural-language keywords (match across title, description, brand, fabric, collection)
  if (parsedIntent && parsedIntent.cleanedKeywords.length > 0) {
    const residualKeywords = parsedIntent.cleanedKeywords;
    list = list.filter((p) => {
      const haystack = [
        p.title,
        p.description,
        p.brandName,
        p.categorySlug,
        p.subcategorySlug,
        p.collectionName ?? "",
        p.seasonTag ?? "",
        p.attributes.fabricOrMaterial ?? "",
        p.attributes.color ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return residualKeywords.some((kw) => haystack.includes(kw));
    });
  }

  // Sorting
  const sortMode = effective.sort ?? "best_value";
  list.sort((a, b) => {
    switch (sortMode) {
      case "biggest_drop":
        return b.priceDropPkr - a.priceDropPkr || b.discountPercent - a.discountPercent;
      case "price_asc":
        return a.currentPricePkr - b.currentPricePkr;
      case "price_desc":
        return b.currentPricePkr - a.currentPricePkr;
      case "newest":
        return new Date(b.discoveredAt).getTime() - new Date(a.discoveredAt).getTime();
      case "ending_soon": {
        const aExp = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bExp = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        return aExp - bExp;
      }
      case "trending": {
        const aStats = analyticsMap[a.id] ?? { views: 0, saves: 0 };
        const bStats = analyticsMap[b.id] ?? { views: 0, saves: 0 };
        const aScore = a.baseSaves + aStats.saves * 4 + Math.round((a.baseViews + aStats.views * 2) * 0.25);
        const bScore = b.baseSaves + bStats.saves * 4 + Math.round((b.baseViews + bStats.views * 2) * 0.25);
        return bScore - aScore;
      }
      case "best_value":
      default:
        return b.dealScore.total - a.dealScore.total || b.discountPercent - a.discountPercent;
    }
  });

  const pageSize = Math.max(1, Math.min(48, effective.pageSize ?? 12));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.max(1, Math.min(totalPages, effective.page ?? 1));
  const start = (page - 1) * pageSize;
  const items = list.slice(start, start + pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    parsedIntent,
  };
}

export function queryBrands(brands: BrandRecord[], q?: string, category?: string): BrandRecord[] {
  let result = [...brands];
  if (category && category !== "all") {
    result = result.filter((b) => b.categories.includes(category));
  }
  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    result = result.filter(
      (b) =>
        b.name.toLowerCase().includes(term) ||
        b.tagline.toLowerCase().includes(term) ||
        b.description.toLowerCase().includes(term) ||
        b.headquarters.toLowerCase().includes(term)
    );
  }
  return result;
}
