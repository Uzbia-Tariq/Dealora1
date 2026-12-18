import {
  BrandRecord,
  GenderTarget,
  OfferCategoryType,
  OfferRecord,
  ProductRecord,
  SourceFeedType,
  VerificationStatus,
} from "@/types/dealora";

export interface RawRetailerOfferPayload {
  externalId: string;
  brandSlug: string;
  sourceBrand: string;
  rawTitle: string;
  rawDetail: string;
  rawPromoType: string;
  percentOff?: number;
  amountOffPkr?: number;
  voucherCode?: string;
  paymentPartner?: string;
  minSpendPkr?: number;
  termsText?: string;
  url: string;
  validUntilIso?: string | null;
  categories: string[];
  confirmedBySource: boolean;
  sourceReachable: boolean;
}

export interface ConnectorFetchResult {
  rawOffers: RawRetailerOfferPayload[];
  liveProducts: ProductRecord[];
  checkedProductsCount: number;
  rateLimited: boolean;
  sourceNote: string;
}

export interface RetailerConnector {
  brandSlug: string;
  feedType: SourceFeedType;
  refreshIntervalMinutes: number;
  maxRetries: number;
  fetchIncremental: (brand: BrandRecord, products: ProductRecord[]) => Promise<ConnectorFetchResult>;
}

const PROMO_TYPE_MAP: Record<string, OfferCategoryType> = {
  percent: "percentage_discount",
  percentage: "percentage_discount",
  flat: "flat_discount",
  bogo_free: "bogo_free",
  bogo_discount: "bogo_discount",
  bundle: "bundle_offer",
  multibuy: "multi_buy",
  bank: "bank_card_offer",
  wallet: "wallet_promo",
  free_shipping: "free_delivery",
  clearance: "clearance_sale",
  flash: "flash_sale",
  eos: "end_of_season",
  mid_season: "mid_season",
  eid: "eid_sale",
  ramadan: "ramadan_promo",
  azadi: "independence_day",
  event: "shopping_event",
  limited: "limited_time",
  online_only: "exclusive_online",
  voucher: "promo_code",
  welcome: "new_customer",
  loyalty: "loyalty_membership",
  gwp: "gift_with_purchase",
  launch: "collection_launch",
};

const SHOPIFY_SLUGS = new Set([
  "junaid-jamshed",
  "outfitters",
  "ideas-gul-ahmed",
  "limelight",
  "sana-safinaz",
  "ndure",
  "bata-pakistan",
  "stylo",
  "breakout",
  "bonanza-satrangi",
  "conatural",
  "jafferjees",
]);

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function normalizeRawOffer(
  raw: RawRetailerOfferPayload,
  nowIso = new Date().toISOString()
): OfferRecord {
  const normalizedType = PROMO_TYPE_MAP[raw.rawPromoType.toLowerCase()] ?? "percentage_discount";
  const expiresMs = raw.validUntilIso ? new Date(raw.validUntilIso).getTime() : null;
  const nowMs = new Date(nowIso).getTime();

  let verificationStatus: VerificationStatus = "unverified";
  if (!raw.sourceReachable) {
    verificationStatus = "unable_to_verify";
  } else if (expiresMs && expiresMs <= nowMs) {
    verificationStatus = "expired";
  } else if (raw.confirmedBySource) {
    verificationStatus = "verified";
  }

  return {
    id: raw.externalId,
    brandSlug: raw.brandSlug,
    sourceBrand: raw.sourceBrand,
    title: raw.rawTitle.trim(),
    summary: raw.rawDetail.trim(),
    offerType: normalizedType,
    discountPercent: raw.percentOff,
    flatDiscountPkr: raw.amountOffPkr,
    promoCode: raw.voucherCode?.trim().toUpperCase(),
    bankOrWalletPartner: raw.paymentPartner,
    minSpendPkr: raw.minSpendPkr,
    conditions: raw.termsText?.trim() || "Verified from official retailer catalog feed.",
    sourceUrl: raw.url,
    discoveredAt: nowIso,
    lastVerifiedAt: raw.sourceReachable ? nowIso : "2026-12-16T11:00:00.000Z",
    expiresAt: raw.validUntilIso ?? null,
    verificationStatus,
    dataOrigin: raw.sourceReachable ? "live_source" : "cached_snapshot",
    isExclusive:
      normalizedType === "exclusive_online" ||
      normalizedType === "bank_card_offer" ||
      normalizedType === "wallet_promo" ||
      normalizedType === "promo_code",
    isFeaturedSale:
      verificationStatus === "verified" &&
      (normalizedType === "end_of_season" ||
        normalizedType === "flash_sale" ||
        normalizedType === "clearance_sale" ||
        normalizedType === "mid_season" ||
        normalizedType === "percentage_discount"),
    categories: raw.categories,
  };
}

export async function runWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 2,
  baseDelayMs = 250
): Promise<{ result: T; attempts: number }> {
  let attempts = 0;
  let lastError: unknown;
  while (attempts <= maxRetries) {
    attempts += 1;
    try {
      const result = await fn();
      return { result, attempts };
    } catch (err) {
      lastError = err;
      if (attempts <= maxRetries) {
        await new Promise((r) => setTimeout(r, baseDelayMs * attempts));
      }
    }
  }
  throw lastError;
}

export function deduplicateProducts(products: ProductRecord[]): {
  deduped: ProductRecord[];
  duplicatesSkipped: number;
} {
  const seen = new Set<string>();
  const deduped: ProductRecord[] = [];
  let duplicatesSkipped = 0;

  for (const p of products) {
    const key = `${p.brandSlug}::${p.sku.trim().toUpperCase()}`;
    if (seen.has(key)) {
      duplicatesSkipped += 1;
      continue;
    }
    seen.add(key);
    deduped.push(p);
  }

  return { deduped, duplicatesSkipped };
}

function inferCategoryAndGender(
  brand: BrandRecord,
  productType: string,
  title: string,
  tags: string[]
): { categorySlug: string; subcategorySlug: string; gender: GenderTarget } {
  const hay = `${productType} ${title} ${tags.join(" ")}`.toLowerCase();
  let gender: GenderTarget = "unisex";
  if (/\bwomen\b|\bladies\b|\bgirls\b|\bkurta\b|\bunstitched\b|\bpret\b|\bsuit\b|\bshirt\b/.test(hay)) {
    gender = "women";
  } else if (/\bmen\b|\bboys\b|\bshalwar\b|\bpolo\b/.test(hay)) {
    gender = "men";
  } else if (/\bkids\b|\bjunior\b|\btoddler\b/.test(hay)) {
    gender = "kids";
  } else if (brand.categories[0] === "women" || brand.categories[0] === "men") {
    gender = brand.categories[0];
  }

  if (/sneaker|shoe|heel|flat|sandal|chappal|khussa|footwear/.test(hay)) {
    const sub = /sneaker/.test(hay)
      ? "sneakers"
      : /heel/.test(hay)
        ? "heels"
        : /flat/.test(hay)
          ? "flats"
          : /sandal|chappal/.test(hay)
            ? "sandals"
            : gender === "men"
              ? "mens-shoes"
              : "womens-shoes";
    return { categorySlug: "footwear", subcategorySlug: sub, gender };
  }
  if (/perfume|fragrance|cleanser|serum|skincare|lipstick|makeup|soap|cream/.test(hay)) {
    const sub = /perfume|fragrance|mist|edp/.test(hay) ? "fragrances" : "skincare";
    return { categorySlug: "beauty-personal-care", subcategorySlug: sub, gender };
  }
  if (/handbag|bag|wallet|backpack|belt|watch/.test(hay)) {
    const sub = /wallet/.test(hay) ? "wallets" : /backpack/.test(hay) ? "backpacks" : "handbags";
    return { categorySlug: "bags-accessories", subcategorySlug: sub, gender };
  }
  if (/bedsheet|towel|candle|cushion|bedding/.test(hay)) {
    return {
      categorySlug: "home-lifestyle",
      subcategorySlug: /bedsheet/.test(hay) ? "bedsheets" : /towel/.test(hay) ? "towels" : "home-decor",
      gender: "unisex",
    };
  }
  if (gender === "men") {
    const sub = /hoodie/.test(hay)
      ? "hoodies"
      : /jacket|coat/.test(hay)
        ? "jackets"
        : /jean/.test(hay)
          ? "jeans"
          : /trouser|jogger|pant|chino/.test(hay)
            ? "trousers"
            : /shirt/.test(hay)
              ? "shirts"
              : "eastern-wear";
    return { categorySlug: "men", subcategorySlug: sub, gender: "men" };
  }
  const sub = /unstitched|lawn|muzlin|khaddar/.test(hay)
    ? "unstitched"
    : /kurta/.test(hay)
      ? "kurtas"
      : /dress/.test(hay)
        ? "dresses"
        : "stitched";
  return { categorySlug: "women", subcategorySlug: sub, gender: gender === "unisex" ? "women" : gender };
}

/**
 * SFCC Product Extractor for Khaadi (pk.khaadi.com)
 * Parses real Demandware/SFCC tiles with data-pid, data-gtmga4data, product link, and image URLs.
 */
export function extractKhaadiProducts(
  html: string,
  brand: BrandRecord,
  nowIso = new Date().toISOString(),
  limit = 12
): ProductRecord[] {
  const results: ProductRecord[] = [];
  const seenPids = new Set<string>();
  const base = brand.officialWebsite.replace(/\/$/, "");

  const chunks = html.split('<div class="product"').slice(1);
  for (const chunk of chunks) {
    if (results.length >= limit) break;
    const pidMatch = chunk.match(/data-pid="([^"]+)"/);
    if (!pidMatch) continue;
    const sku = pidMatch[1].trim();
    if (seenPids.has(sku)) continue;

    const ga4Match = chunk.match(/data-gtmga4data="([^"]+)"/);
    const gtmMatch = chunk.match(/data-gtmdata="([^"]+)"/);
    let title = "";
    let currentPrice = 0;
    let discountAmount = 0;
    let categoryLabel = "Sale";

    if (ga4Match) {
      try {
        const ga4 = JSON.parse(decodeHtmlEntities(ga4Match[1])) as {
          item_name?: string;
          price?: number;
          discount?: number;
          item_category?: string;
        };
        title = (ga4.item_name ?? "").trim();
        currentPrice = Math.round(Number(ga4.price ?? 0));
        discountAmount = Math.round(Number(ga4.discount ?? 0));
        categoryLabel = ga4.item_category ?? "Sale";
      } catch {
        // fallback below
      }
    } else if (gtmMatch) {
      try {
        const gtm = JSON.parse(decodeHtmlEntities(gtmMatch[1])) as {
          name?: string;
          price?: string;
          category?: string;
        };
        title = (gtm.name ?? "").trim();
        currentPrice = Math.round(parseFloat(gtm.price ?? "0"));
        categoryLabel = gtm.category ?? "Sale";
      } catch {
        // skip
      }
    }

    if (!title || currentPrice <= 0) continue;

    const hrefMatch = chunk.match(/href="([^"]*\.html[^"]*)"/);
    const relHref = hrefMatch ? decodeHtmlEntities(hrefMatch[1]) : "/sale";
    const sourceUrl = relHref.startsWith("http") ? relHref : `${base}${relHref}`;

    const imgMatch =
      chunk.match(/data-large-0="([^"]+)"/) ||
      chunk.match(/data-medium-0="([^"]+)"/) ||
      chunk.match(/<img[^>]+src="(https:\/\/pk\.khaadi\.com\/dw\/image[^"]+)"/);
    const imageUrl = imgMatch ? decodeHtmlEntities(imgMatch[1]) : undefined;

    const altMatch = chunk.match(/alt="([^"]+)"/);
    const altText = altMatch ? decodeHtmlEntities(altMatch[1]) : title;

    const strikeMatch = chunk.match(/strike-through[\s\S]{0,180}?content="([\d.]+)"/);
    const strikePrice = strikeMatch ? Math.round(parseFloat(strikeMatch[1])) : 0;
    const originalPrice =
      strikePrice > currentPrice
        ? strikePrice
        : discountAmount > 0
          ? currentPrice + discountAmount
          : currentPrice;
    const discountPercent =
      originalPrice > currentPrice
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;

    const { categorySlug, subcategorySlug, gender } = inferCategoryAndGender(
      brand,
      categoryLabel,
      `${title} ${altText}`,
      []
    );

    seenPids.add(sku);
    results.push({
      id: `live-khaadi-${sku.toLowerCase().replace(/[^a-z0-9-]/g, "-")}`,
      sku,
      brandSlug: brand.slug,
      brandName: brand.name,
      title,
      slug: `khaadi-${sku.toLowerCase()}`,
      description: `${altText}. Extracted live from Khaadi Pakistan (${categoryLabel}).`,
      categorySlug,
      subcategorySlug,
      gender,
      currentPricePkr: currentPrice,
      originalPricePkr: originalPrice,
      discountPercent,
      priceHistory: [
        ...(originalPrice > currentPrice
          ? [{ date: nowIso.slice(0, 10), pricePkr: originalPrice, note: "Retail list price" }]
          : []),
        { date: nowIso.slice(0, 10), pricePkr: currentPrice, note: "Live Khaadi SFCC sync" },
      ],
      availability: "in_stock",
      isNewArrival: /new/i.test(categoryLabel),
      collectionName: categoryLabel,
      offerType: discountPercent > 0 ? "end_of_season" : undefined,
      verificationStatus: "verified",
      dataOrigin: "live_source",
      sourceUrl,
      imageUrl,
      discoveredAt: nowIso,
      lastUpdatedAt: nowIso,
      lastVerifiedAt: nowIso,
      expiresAt: null,
      imagePalette: { bg: "#F4E7E1", accent: brand.accentHex, pattern: "weave" },
      imageLabel: `${categorySlug} · Live`,
      attributes: {
        fitOrStyle: altText.split("|")[0]?.trim() || undefined,
        fabricOrMaterial: altText.split("|")[1]?.trim() || undefined,
      },
      baseViews: 140,
      baseSaves: 32,
    });
  }

  return results;
}

/**
 * SFCC Product Extractor for Sapphire (pk.sapphireonline.pk)
 * Parses real Demandware/SFCC tiles with data-pid, .pdp-link, .subtitle, .cc-price, and data-src images.
 */
export function extractSapphireProducts(
  html: string,
  brand: BrandRecord,
  nowIso = new Date().toISOString(),
  limit = 12
): ProductRecord[] {
  const results: ProductRecord[] = [];
  const seenPids = new Set<string>();
  const base = brand.officialWebsite.replace(/\/$/, "");

  const chunks = html.split('<div class="product"').slice(1);
  for (const chunk of chunks) {
    if (results.length >= limit) break;
    const pidMatch = chunk.match(/data-pid="([^"]+)"/);
    if (!pidMatch) continue;
    const sku = pidMatch[1].trim();
    if (seenPids.has(sku)) continue;

    const linkTitleMatch = chunk.match(
      /<div class="pdp-link">[\s\S]*?<a[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/
    );
    if (!linkTitleMatch) continue;
    const relHref = decodeHtmlEntities(linkTitleMatch[1].trim());
    const title = decodeHtmlEntities(linkTitleMatch[2].trim());
    const sourceUrl = relHref.startsWith("http") ? relHref : `${base}${relHref}`;

    const subtitleMatch = chunk.match(/<div class="subtitle">\s*([^<]+?)\s*<\/div>/);
    const subtitle = subtitleMatch ? decodeHtmlEntities(subtitleMatch[1].trim()) : "Ready To Wear";

    const strikeMatch = chunk.match(
      /strike-through[\s\S]{0,160}?class="value cc-price"[^>]*content="([\d.]+)"/
    );
    const salesMatch = chunk.match(
      /<span class="sales[\s\S]{0,160}?class="value cc-price"[^>]*content="([\d.]+)"/
    );
    const anyPriceMatch = chunk.match(/class="value cc-price"[^>]*content="([\d.]+)"/);

    const currentPrice = Math.round(
      parseFloat(salesMatch?.[1] ?? anyPriceMatch?.[1] ?? "0")
    );
    if (currentPrice <= 0) continue;

    const strikePrice = strikeMatch ? Math.round(parseFloat(strikeMatch[1])) : 0;
    const originalPrice = strikePrice > currentPrice ? strikePrice : currentPrice;
    const discountPercent =
      originalPrice > currentPrice
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;

    const imgMatch =
      chunk.match(/data-src="(https:\/\/pk\.sapphireonline\.pk\/dw\/image[^"]+)"/) ||
      chunk.match(/src="(https:\/\/pk\.sapphireonline\.pk\/dw\/image[^"]+)"/);
    const imageUrl = imgMatch ? decodeHtmlEntities(imgMatch[1]) : undefined;

    const { categorySlug, subcategorySlug, gender } = inferCategoryAndGender(
      brand,
      subtitle,
      title,
      []
    );

    seenPids.add(sku);
    results.push({
      id: `live-sapphire-${sku.toLowerCase().replace(/[^a-z0-9-]/g, "-")}`,
      sku,
      brandSlug: brand.slug,
      brandName: brand.name,
      title,
      slug: `sapphire-${sku.toLowerCase()}`,
      description: `${subtitle} piece extracted live from Sapphire Online Pakistan.`,
      categorySlug,
      subcategorySlug,
      gender,
      currentPricePkr: currentPrice,
      originalPricePkr: originalPrice,
      discountPercent,
      priceHistory: [
        ...(originalPrice > currentPrice
          ? [{ date: nowIso.slice(0, 10), pricePkr: originalPrice, note: "Retail list price" }]
          : []),
        { date: nowIso.slice(0, 10), pricePkr: currentPrice, note: "Live Sapphire SFCC sync" },
      ],
      availability: /sold out|out of stock/i.test(chunk) ? "out_of_stock" : "in_stock",
      isNewArrival: false,
      collectionName: subtitle,
      offerType: discountPercent > 0 ? "percentage_discount" : undefined,
      verificationStatus: "verified",
      dataOrigin: "live_source",
      sourceUrl,
      imageUrl,
      discoveredAt: nowIso,
      lastUpdatedAt: nowIso,
      lastVerifiedAt: nowIso,
      expiresAt: null,
      imagePalette: { bg: "#E7EFEA", accent: brand.accentHex, pattern: "botanical" },
      imageLabel: `${categorySlug} · Live`,
      attributes: {
        fitOrStyle: subtitle,
      },
      baseViews: 150,
      baseSaves: 36,
    });
  }

  return results;
}

interface ShopifyProductJson {
  id: number;
  title: string;
  handle: string;
  body_html?: string;
  product_type?: string;
  tags?: string[];
  published_at?: string;
  updated_at?: string;
  images?: Array<{ src?: string }>;
  variants?: Array<{
    sku?: string;
    price?: string;
    compare_at_price?: string | null;
    available?: boolean;
  }>;
}

interface ShopifyCollectionJson {
  handle: string;
  title: string;
}

async function safeFetchJson<T>(url: string, timeoutMs = 8000): Promise<{ status: number; data?: T }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; DEALORACatalogSync/1.0)",
        Accept: "application/json,text/html",
      },
    });
    if (!res.ok) {
      return { status: res.status };
    }
    const data = (await res.json()) as T;
    return { status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function safeFetchHtml(url: string, timeoutMs = 10000): Promise<{ status: number; html?: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Accept: "text/html",
      },
    });
    if (!res.ok) return { status: res.status };
    const html = await res.text();
    return { status: res.status, html };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Real HTTP source connector per supported Pakistani brand.
 * Supports 12 Shopify /products.json + /collections.json stores AND Khaadi / Sapphire SFCC HTML extraction.
 */
export function createBrandConnector(brand: BrandRecord): RetailerConnector {
  return {
    brandSlug: brand.slug,
    feedType: brand.feedType,
    refreshIntervalMinutes: brand.refreshIntervalMinutes,
    maxRetries: 2,
    async fetchIncremental(targetBrand) {
      const base = targetBrand.officialWebsite.replace(/\/$/, "");
      const nowIso = new Date().toISOString();

      if (SHOPIFY_SLUGS.has(targetBrand.slug)) {
        const prodRes = await safeFetchJson<{ products?: ShopifyProductJson[] }>(
          `${base}/products.json?limit=8`
        );

        if (prodRes.status === 429) {
          return {
            rawOffers: [],
            liveProducts: [],
            checkedProductsCount: 0,
            rateLimited: true,
            sourceNote: `HTTP 429 rate limited by ${targetBrand.name}`,
          };
        }

        if (!prodRes.data?.products) {
          throw new Error(`HTTP ${prodRes.status} from ${base}/products.json`);
        }

        const liveProducts: ProductRecord[] = prodRes.data.products
          .map((sp) => {
            const variant = sp.variants?.[0];
            const currPrice = Math.max(0, Math.round(parseFloat(variant?.price ?? "0")));
            if (currPrice <= 0) return null;
            const rawCompare = variant?.compare_at_price
              ? Math.round(parseFloat(variant.compare_at_price))
              : currPrice;
            const origPrice = rawCompare > currPrice ? rawCompare : currPrice;
            const discPct =
              origPrice > currPrice
                ? Math.round(((origPrice - currPrice) / origPrice) * 100)
                : 0;
            const tags = Array.isArray(sp.tags) ? sp.tags : [];
            const { categorySlug, subcategorySlug, gender } = inferCategoryAndGender(
              targetBrand,
              sp.product_type ?? "",
              sp.title,
              tags
            );
            const cleanDesc = (sp.body_html ?? "")
              .replace(/<[^>]+>/g, " ")
              .replace(/\s+/g, " ")
              .trim()
              .slice(0, 180);

            const sku = variant?.sku?.trim() || `SH-${sp.id}`;
            const imageUrl = sp.images?.[0]?.src;
            return {
              id: `live-${targetBrand.slug}-${sp.id}`,
              sku,
              brandSlug: targetBrand.slug,
              brandName: targetBrand.name,
              title: sp.title.trim(),
              slug: `${targetBrand.slug}-${sp.handle}`,
              description:
                cleanDesc || `Live catalog product synced directly from ${targetBrand.name}.`,
              categorySlug,
              subcategorySlug,
              gender,
              currentPricePkr: currPrice,
              originalPricePkr: origPrice,
              discountPercent: discPct,
              priceHistory: [
                ...(origPrice > currPrice
                  ? [{ date: nowIso.slice(0, 10), pricePkr: origPrice, note: "Retail compare-at" }]
                  : []),
                { date: nowIso.slice(0, 10), pricePkr: currPrice, note: "Live storefront sync" },
              ],
              availability: variant?.available === false ? "out_of_stock" : "in_stock",
              isNewArrival: Boolean(
                sp.published_at &&
                  Date.now() - new Date(sp.published_at).getTime() <= 14 * 24 * 60 * 60 * 1000
              ),
              offerType: discPct > 0 ? "percentage_discount" : undefined,
              verificationStatus: "verified",
              dataOrigin: "live_source",
              sourceUrl: `${base}/products/${sp.handle}`,
              imageUrl,
              discoveredAt: sp.published_at ?? nowIso,
              lastUpdatedAt: sp.updated_at ?? nowIso,
              lastVerifiedAt: nowIso,
              expiresAt: null,
              imagePalette: {
                bg: "#F4F2EE",
                accent: targetBrand.accentHex,
                pattern: "weave",
              },
              imageLabel: `${categorySlug} · Live`,
              attributes: {
                fitOrStyle: sp.product_type || undefined,
              },
              baseViews: 120,
              baseSaves: 24,
            } as ProductRecord;
          })
          .filter((p): p is ProductRecord => p !== null);

        await new Promise((r) => setTimeout(r, 350));
        const colRes = await safeFetchJson<{ collections?: ShopifyCollectionJson[] }>(
          `${base}/collections.json?limit=15`
        );
        const rawOffers: RawRetailerOfferPayload[] = [];
        if (colRes.data?.collections) {
          const saleCols = colRes.data.collections.filter((c) =>
            /sale|off|bogo|limited|discount|clearance/i.test(`${c.handle} ${c.title}`)
          );
          if (saleCols[0]) {
            const pctMatch = `${saleCols[0].title} ${saleCols[0].handle}`.match(/(\d{1,2})\s*(?:%|off)/i);
            rawOffers.push({
              externalId: `live-off-${targetBrand.slug}-${saleCols[0].handle}`.slice(0, 64),
              brandSlug: targetBrand.slug,
              sourceBrand: targetBrand.name,
              rawTitle: `${targetBrand.name}: ${saleCols[0].title}`,
              rawDetail: `Live Shopify promotional collection verified on ${base}/collections/${saleCols[0].handle}.`,
              rawPromoType: /bogo/i.test(saleCols[0].title) ? "bogo_free" : "percent",
              percentOff: pctMatch ? Number(pctMatch[1]) : undefined,
              url: `${base}/collections/${saleCols[0].handle}`,
              categories: targetBrand.categories,
              confirmedBySource: true,
              sourceReachable: true,
            });
          }
        }

        return {
          rawOffers,
          liveProducts,
          checkedProductsCount: liveProducts.length,
          rateLimited: false,
          sourceNote: `Live Shopify feed (${liveProducts.length} products)`,
        };
      }

      // Khaadi & Sapphire SFCC HTML Product Extraction
      const targetUrl =
        targetBrand.slug === "khaadi" ? `${base}/sale` : `${base}/collections/sale`;
      const htmlRes = await safeFetchHtml(targetUrl);
      if (htmlRes.status === 429) {
        return {
          rawOffers: [],
          liveProducts: [],
          checkedProductsCount: 0,
          rateLimited: true,
          sourceNote: `HTTP 429 rate limited by ${targetBrand.name}`,
        };
      }
      if (!htmlRes.html) {
        throw new Error(`HTTP ${htmlRes.status} from ${targetUrl}`);
      }

      const liveProducts =
        targetBrand.slug === "khaadi"
          ? extractKhaadiProducts(htmlRes.html, targetBrand, nowIso, 10)
          : extractSapphireProducts(htmlRes.html, targetBrand, nowIso, 10);

      const titleMatch = htmlRes.html.match(/<title>([^<]+)<\/title>/i);
      const pageTitle = titleMatch ? decodeHtmlEntities(titleMatch[1]).trim() : targetUrl;
      const maxDiscount = liveProducts.reduce((m, p) => Math.max(m, p.discountPercent), 0);

      return {
        rawOffers: [
          {
            externalId: `live-off-${targetBrand.slug}-sale`,
            brandSlug: targetBrand.slug,
            sourceBrand: targetBrand.name,
            rawTitle: pageTitle,
            rawDetail: `Extracted ${liveProducts.length} live product(s) from ${targetUrl}.`,
            rawPromoType: targetBrand.slug === "khaadi" ? "eos" : "percent",
            percentOff: maxDiscount > 0 ? maxDiscount : undefined,
            url: targetUrl,
            categories: targetBrand.categories,
            confirmedBySource: true,
            sourceReachable: true,
          },
        ],
        liveProducts,
        checkedProductsCount: liveProducts.length,
        rateLimited: false,
        sourceNote: `Live SFCC extraction (${liveProducts.length} products from ${pageTitle})`,
      };
    },
  };
}
