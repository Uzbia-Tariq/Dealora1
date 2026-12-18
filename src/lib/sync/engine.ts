import { BRANDS } from "@/data/brands";
import { OFFERS } from "@/data/offers";
import { PRODUCTS } from "@/data/products";
import { deriveLiveLabels, formatPkr } from "@/lib/format";
import { createBrandConnector, deduplicateProducts, normalizeRawOffer, runWithRetry } from "@/lib/sync/connectors";
import { applyOfferLifecycle } from "@/lib/sync/lifecycle";
import { BrandRecord, LiveUpdateEvent, OfferRecord, ProductRecord, SyncRunLog } from "@/types/dealora";

export function buildInitialLiveEvents(
  products: ProductRecord[] = PRODUCTS,
  offers: OfferRecord[] = OFFERS
): LiveUpdateEvent[] {
  const events: LiveUpdateEvent[] = [];

  for (const prod of products) {
    if (prod.priceHistory.length >= 2 && prod.verificationStatus === "verified") {
      const prev = prod.priceHistory[prod.priceHistory.length - 2].pricePkr;
      if (prod.currentPricePkr < prev) {
        const drop = prev - prod.currentPricePkr;
        events.push({
          id: `evt-drop-${prod.id}`,
          timestamp: prod.lastUpdatedAt,
          eventType: "price_drop",
          label: "Price Dropped",
          brandSlug: prod.brandSlug,
          brandName: prod.brandName,
          title: `${prod.brandName} ${prod.title} dropped by ${formatPkr(drop)}`,
          detail: `Down from ${formatPkr(prev)} to ${formatPkr(prod.currentPricePkr)} (${prod.discountPercent}% off).`,
          targetHref: `/products/${prod.id}`,
          verificationStatus: prod.verificationStatus,
          sourceNote: prod.dataOrigin === "live_source" ? "Live storefront sync" : "Dev catalog snapshot",
        });
      }
    }
  }

  for (const offer of offers) {
    if (offer.verificationStatus === "verified" && offer.isFeaturedSale) {
      events.push({
        id: `evt-offer-${offer.id}`,
        timestamp: offer.lastVerifiedAt,
        eventType: "new_sale",
        label: "Verified Offer",
        brandSlug: offer.brandSlug,
        brandName: offer.sourceBrand,
        title: `${offer.sourceBrand}: ${offer.title}`,
        detail: offer.summary,
        targetHref: `/brands/${offer.brandSlug}`,
        verificationStatus: offer.verificationStatus,
        sourceNote: offer.dataOrigin === "live_source" ? "Live storefront sync" : "Cached snapshot",
      });
    }
  }

  for (const prod of products) {
    const labels = deriveLiveLabels(prod);
    if (labels.includes("Just Added") && !events.some((e) => e.targetHref === `/products/${prod.id}`)) {
      events.push({
        id: `evt-new-${prod.id}`,
        timestamp: prod.discoveredAt,
        eventType: "new_product",
        label: "Just Added",
        brandSlug: prod.brandSlug,
        brandName: prod.brandName,
        title: `New arrival indexed: ${prod.title}`,
        detail: `${formatPkr(prod.currentPricePkr)} · ${prod.brandName}`,
        targetHref: `/products/${prod.id}`,
        verificationStatus: prod.verificationStatus,
        sourceNote: prod.dataOrigin === "live_source" ? "Live storefront sync" : "Dev catalog snapshot",
      });
    }
  }

  return events
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 24);
}

export function buildInitialSyncLogs(brands: BrandRecord[] = BRANDS): SyncRunLog[] {
  return brands.map((b) => ({
    id: `sync-${b.slug}-init`,
    brandSlug: b.slug,
    brandName: b.name,
    startedAt: new Date(new Date(b.lastSyncedAt).getTime() - 1800).toISOString(),
    completedAt: b.lastSyncedAt,
    status: b.connectorHealth === "degraded" ? "partial" : "success",
    productsChecked: PRODUCTS.filter((p) => p.brandSlug === b.slug).length,
    productsUpdated: 0,
    priceDropsDetected: PRODUCTS.filter(
      (p) =>
        p.brandSlug === b.slug &&
        p.priceHistory.length >= 2 &&
        p.currentPricePkr < p.priceHistory[p.priceHistory.length - 2].pricePkr
    ).length,
    offersVerified: OFFERS.filter(
      (o) => o.brandSlug === b.slug && o.verificationStatus === "verified"
    ).length,
    offersExpired: OFFERS.filter(
      (o) => o.brandSlug === b.slug && o.verificationStatus === "expired"
    ).length,
    duplicatesSkipped: 0,
    attempts: 1,
    message: `Initial ${b.dataOrigin} snapshot (${b.feedType.replace(/_/g, " ")}). Run live sync to fetch upstream data.`,
  }));
}

export async function runBrandSync(
  brand: BrandRecord,
  currentProducts: ProductRecord[],
  currentOffers: OfferRecord[],
  nowIso = new Date().toISOString()
): Promise<{
  updatedBrand: BrandRecord;
  products: ProductRecord[];
  offers: OfferRecord[];
  log: SyncRunLog;
  newEvents: LiveUpdateEvent[];
}> {
  const startedAt = nowIso;
  const connector = createBrandConnector(brand);
  const { deduped, duplicatesSkipped } = deduplicateProducts(currentProducts);

  let updatedProducts = [...deduped];
  let updatedOffers = [...currentOffers];
  const newEvents: LiveUpdateEvent[] = [];

  try {
    const { result, attempts } = await runWithRetry(
      () => connector.fetchIncremental(brand, updatedProducts),
      connector.maxRetries
    );

    if (result.rateLimited) {
      return {
        updatedBrand: {
          ...brand,
          lastSyncedAt: nowIso,
          consecutiveFailures: (brand.consecutiveFailures ?? 0) + 1,
          connectorHealth: "rate_limited",
        },
        products: updatedProducts,
        offers: updatedOffers,
        log: {
          id: `sync-${brand.slug}-${Date.now()}`,
          brandSlug: brand.slug,
          brandName: brand.name,
          startedAt,
          completedAt: new Date().toISOString(),
          status: "rate_limited",
          productsChecked: 0,
          productsUpdated: 0,
          priceDropsDetected: 0,
          offersVerified: 0,
          offersExpired: 0,
          duplicatesSkipped,
          attempts,
          message: result.sourceNote,
        },
        newEvents: [],
      };
    }

    let productsUpdated = 0;
    let priceDropsDetected = 0;

    for (const rawOffer of result.rawOffers) {
      const normalized = normalizeRawOffer(rawOffer, nowIso);
      const existsIdx = updatedOffers.findIndex((o) => o.id === normalized.id);
      if (existsIdx >= 0) {
        updatedOffers[existsIdx] = normalized;
      } else {
        updatedOffers.unshift(normalized);
        newEvents.push({
          id: `evt-sync-${normalized.id}-${Date.now()}`,
          timestamp: nowIso,
          eventType: "new_promotion",
          label: "Verified Offer",
          brandSlug: brand.slug,
          brandName: brand.name,
          title: normalized.title,
          detail: normalized.summary,
          targetHref: `/brands/${brand.slug}`,
          verificationStatus: normalized.verificationStatus,
          sourceNote: `${brand.feedType.replace(/_/g, " ")} live sync`,
        });
      }
    }

    // Merge real live-fetched products into catalog
    for (const liveProd of result.liveProducts) {
      const existingIdx = updatedProducts.findIndex(
        (p) => p.brandSlug === liveProd.brandSlug && (p.id === liveProd.id || p.sku === liveProd.sku)
      );
      if (existingIdx >= 0) {
        const prev = updatedProducts[existingIdx];
        const isDrop = liveProd.currentPricePkr < prev.currentPricePkr;
        if (isDrop) {
          priceDropsDetected += 1;
          newEvents.push({
            id: `evt-drop-${liveProd.id}-${Date.now()}`,
            timestamp: nowIso,
            eventType: "price_drop",
            label: "Price Dropped",
            brandSlug: brand.slug,
            brandName: brand.name,
            title: `${brand.name} ${liveProd.title} dropped to ${formatPkr(liveProd.currentPricePkr)}`,
            detail: `Down from ${formatPkr(prev.currentPricePkr)}`,
            targetHref: `/products/${prev.id}`,
            verificationStatus: "verified",
            sourceNote: "Live storefront sync",
          });
        }
        updatedProducts[existingIdx] = {
          ...prev,
          currentPricePkr: liveProd.currentPricePkr,
          originalPricePkr: Math.max(prev.originalPricePkr, liveProd.originalPricePkr),
          discountPercent: liveProd.discountPercent,
          availability: liveProd.availability,
          dataOrigin: "live_source",
          verificationStatus: "verified",
          sourceUrl: liveProd.sourceUrl,
          lastUpdatedAt: nowIso,
          lastVerifiedAt: nowIso,
          priceHistory:
            prev.currentPricePkr !== liveProd.currentPricePkr
              ? [
                  ...prev.priceHistory,
                  { date: nowIso.slice(0, 10), pricePkr: liveProd.currentPricePkr, note: "Live sync" },
                ]
              : prev.priceHistory,
        };
        productsUpdated += 1;
      } else if (liveProd.currentPricePkr > 0) {
        updatedProducts.unshift(liveProd);
        productsUpdated += 1;
      }
    }

    const lifecycle = applyOfferLifecycle(updatedOffers, updatedProducts, new Date(nowIso).getTime());
    updatedOffers = lifecycle.offers;
    updatedProducts = lifecycle.products;

    const updatedBrand: BrandRecord = {
      ...brand,
      lastSyncedAt: nowIso,
      lastSuccessfulSyncAt: nowIso,
      consecutiveFailures: 0,
      connectorHealth: "healthy",
      dataOrigin: "live_source",
    };

    const log: SyncRunLog = {
      id: `sync-${brand.slug}-${Date.now()}`,
      brandSlug: brand.slug,
      brandName: brand.name,
      startedAt,
      completedAt: new Date().toISOString(),
      status: "success",
      productsChecked: result.checkedProductsCount,
      productsUpdated,
      priceDropsDetected,
      offersVerified: updatedOffers.filter(
        (o) => o.brandSlug === brand.slug && o.verificationStatus === "verified"
      ).length,
      offersExpired: lifecycle.expiredCount,
      duplicatesSkipped,
      attempts,
      message: `${result.sourceNote} — ${productsUpdated} synced/updated, ${lifecycle.expiredCount} expired.`,
    };

    return {
      updatedBrand,
      products: updatedProducts,
      offers: updatedOffers,
      log,
      newEvents,
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : "Connector sync failed";
    return {
      updatedBrand: {
        ...brand,
        lastSyncedAt: nowIso,
        consecutiveFailures: (brand.consecutiveFailures ?? 0) + 1,
        connectorHealth: "unreachable",
      },
      products: updatedProducts,
      offers: updatedOffers,
      log: {
        id: `sync-${brand.slug}-${Date.now()}`,
        brandSlug: brand.slug,
        brandName: brand.name,
        startedAt,
        completedAt: new Date().toISOString(),
        status: "failed",
        productsChecked: 0,
        productsUpdated: 0,
        priceDropsDetected: 0,
        offersVerified: 0,
        offersExpired: 0,
        duplicatesSkipped,
        attempts: connector.maxRetries + 1,
        message: errMsg,
      },
      newEvents: [],
    };
  }
}
