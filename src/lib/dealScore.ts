import { DealScoreBreakdown, ProductRecord } from "@/types/dealora";

export function computeHistoricalAverage(product: ProductRecord): number {
  if (!product.priceHistory.length) return product.originalPricePkr;
  const sum = product.priceHistory.reduce((acc, p) => acc + p.pricePkr, 0);
  return Math.round(sum / product.priceHistory.length);
}

export function computePriceDropAmount(product: ProductRecord): number {
  const highest = Math.max(
    product.originalPricePkr,
    ...product.priceHistory.map((p) => p.pricePkr)
  );
  return Math.max(0, highest - product.currentPricePkr);
}

export function computeDealScore(
  product: ProductRecord,
  extraViews = 0,
  extraSaves = 0,
  nowMs = new Date("2026-12-17T17:30:00.000Z").getTime()
): DealScoreBreakdown {
  // 1. Discount Depth (0-30): 50%+ discount earns full 30 pts
  const discountPct = Math.max(0, product.discountPercent);
  const discountDepthScore = Math.min(30, Math.round((discountPct / 50) * 30));

  // 2. Historical Value (0-30): comparison against recorded price history average
  const avgHistory = computeHistoricalAverage(product);
  const vsAvgPct = avgHistory > 0 ? ((avgHistory - product.currentPricePkr) / avgHistory) * 100 : 0;
  const historicalValueScore =
    vsAvgPct <= 0 ? 6 : Math.min(30, Math.round(8 + (vsAvgPct / 35) * 22));

  // 3. Verification Trust & Freshness (0-20)
  const verifiedAgeHours = Math.max(
    0,
    (nowMs - new Date(product.lastVerifiedAt).getTime()) / (1000 * 60 * 60)
  );
  let verificationTrustScore = 0;
  if (product.verificationStatus === "verified") {
    verificationTrustScore = verifiedAgeHours <= 2 ? 20 : verifiedAgeHours <= 24 ? 17 : 14;
  } else if (product.verificationStatus === "unverified") {
    verificationTrustScore = 8;
  } else if (product.verificationStatus === "unable_to_verify") {
    verificationTrustScore = 5;
  }

  // 4. Demand & Stock Availability (0-20)
  const engagement = product.baseSaves + extraSaves + Math.round((product.baseViews + extraViews) * 0.15);
  const demandPts = Math.min(12, Math.round((engagement / 800) * 12));
  const stockPts =
    product.availability === "in_stock"
      ? 8
      : product.availability === "low_stock"
        ? 6
        : product.availability === "returning_soon"
          ? 3
          : 0;
  const demandAndStockScore = demandPts + stockPts;

  const total = Math.min(
    100,
    discountDepthScore + historicalValueScore + verificationTrustScore + demandAndStockScore
  );

  const reasons: string[] = [];
  if (discountPct >= 30) reasons.push(`${discountPct}% off retail`);
  else if (discountPct > 0) reasons.push(`${discountPct}% below original`);
  if (vsAvgPct >= 15) reasons.push(`${Math.round(vsAvgPct)}% below historical avg`);
  if (product.verificationStatus === "verified") reasons.push("recently verified");
  if (product.availability === "in_stock") reasons.push("in stock");

  return {
    total,
    discountDepthScore,
    historicalValueScore,
    verificationTrustScore,
    demandAndStockScore,
    explanation: reasons.length
      ? `Scored ${total}/100: ${reasons.join(", ")}.`
      : `Scored ${total}/100 based on current catalog pricing and availability.`,
  };
}
