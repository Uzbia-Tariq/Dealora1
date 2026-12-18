import { BRANDS } from "@/data/brands";
import { OFFER_TYPE_CATALOG } from "@/data/categories";
import { computeDealScore } from "@/lib/dealScore";
import { formatPkr } from "@/lib/format";
import { parseNaturalLanguageQuery } from "@/lib/search/nlQueryParser";
import { queryProducts } from "@/lib/search/catalogQuery";
import { BrandRecord, OfferRecord, ProductRecord } from "@/types/dealora";

export interface AssistantProductPick {
  id: string;
  title: string;
  brandName: string;
  brandSlug: string;
  currentPricePkr: number;
  originalPricePkr: number;
  discountPercent: number;
  dealScore: number;
  categorySlug: string;
  subcategorySlug: string;
  roleLabel?: string;
}

export interface AssistantResponse {
  answer: string;
  mode: "outfit_builder" | "brand_comparison" | "catalog_search" | "sales_brief" | "price_intelligence" | "unavailable_notice";
  picks: AssistantProductPick[];
  totalBreakdownPkr?: number;
  remainingBudgetPkr?: number;
  followUpSuggestions: string[];
  dataLimitations?: string;
}

function toPick(p: ProductRecord, roleLabel?: string): AssistantProductPick {
  return {
    id: p.id,
    title: p.title,
    brandName: p.brandName,
    brandSlug: p.brandSlug,
    currentPricePkr: p.currentPricePkr,
    originalPricePkr: p.originalPricePkr,
    discountPercent: p.discountPercent,
    dealScore: computeDealScore(p).total,
    categorySlug: p.categorySlug,
    subcategorySlug: p.subcategorySlug,
    roleLabel,
  };
}

export function runShoppingAssistant(
  userMessage: string,
  products: ProductRecord[],
  offers: OfferRecord[],
  brands: BrandRecord[] = BRANDS
): AssistantResponse {
  const q = userMessage.trim();
  const lower = q.toLowerCase();
  const activeProducts = products.filter((p) => p.verificationStatus === "verified");
  const activeOffers = offers.filter((o) => o.verificationStatus === "verified");

  // 1. Complete Outfit / Multi-item Budget Builder
  const isOutfitRequest = /\boutfit\b|\bcomplete look\b|\bwardrobe\b|\bhead to toe\b/i.test(q);
  if (isOutfitRequest) {
    const parsed = parseNaturalLanguageQuery(q);
    const budget = parsed.interpretedFilters.maxPrice ?? 10000;
    const isWomen = /\bwomen\b|\bladies\b|\bgirl\b/i.test(q);
    const targetGender = isWomen ? "women" : "men";
    const isWinter = /\bwinter\b|\bwarm\b|\bcold\b/i.test(q);

    if (targetGender === "men") {
      const tops = activeProducts
        .filter(
          (p) =>
            p.gender === "men" &&
            ["hoodies", "winter-wear", "shirts", "jackets", "t-shirts"].includes(p.subcategorySlug) &&
            (!isWinter || p.seasonTag?.toLowerCase().includes("winter") || p.subcategorySlug === "hoodies")
        )
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr);

      const bottoms = activeProducts
        .filter((p) => p.gender === "men" && ["jeans", "trousers"].includes(p.subcategorySlug))
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr);

      const shoes = activeProducts
        .filter((p) => p.categorySlug === "footwear" && (p.gender === "men" || p.gender === "unisex"))
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr);

      // Search best-value combination that fits within budget
      let bestCombo: { top: ProductRecord; bottom: ProductRecord; shoe: ProductRecord; total: number } | null = null;
      for (const top of tops) {
        for (const bottom of bottoms) {
          for (const shoe of shoes) {
            const total = top.currentPricePkr + bottom.currentPricePkr + shoe.currentPricePkr;
            if (total <= budget) {
              if (!bestCombo || total > bestCombo.total) {
                bestCombo = { top, bottom, shoe, total };
              }
            }
          }
        }
      }

      if (bestCombo) {
        const picks = [
          toPick(bestCombo.top, "Upper / Layer"),
          toPick(bestCombo.bottom, "Bottom"),
          toPick(bestCombo.shoe, "Footwear"),
        ];
        const remaining = budget - bestCombo.total;
        return {
          mode: "outfit_builder",
          answer: [
            `Here is a verified complete ${isWinter ? "winter " : ""}outfit from DEALORA's live catalog within your ${formatPkr(budget)} budget:`,
            `• Upper: ${bestCombo.top.brandName} ${bestCombo.top.title} — ${formatPkr(bestCombo.top.currentPricePkr)} (${bestCombo.top.discountPercent}% off)`,
            `• Bottom: ${bestCombo.bottom.brandName} ${bestCombo.bottom.title} — ${formatPkr(bestCombo.bottom.currentPricePkr)} (${bestCombo.bottom.discountPercent}% off)`,
            `• Footwear: ${bestCombo.shoe.brandName} ${bestCombo.shoe.title} — ${formatPkr(bestCombo.shoe.currentPricePkr)} (${bestCombo.shoe.discountPercent}% off)`,
            `Total: ${formatPkr(bestCombo.total)} (you save ${formatPkr(
              bestCombo.top.originalPricePkr + bestCombo.bottom.originalPricePkr + bestCombo.shoe.originalPricePkr - bestCombo.total
            )} off original retail, with ${formatPkr(remaining)} remaining).`,
          ].join("\n"),
          picks,
          totalBreakdownPkr: bestCombo.total,
          remainingBudgetPkr: remaining,
          followUpSuggestions: [
            "Swap the hoodie for a winter sweater or overshirt",
            "Show me formal eastern outfits instead",
            "Which banks have extra card discounts today?",
          ],
        };
      }
    } else {
      // Women's winter outfit builder: Stitched/Kurta + Winter Shawl + Footwear
      const dresses = activeProducts
        .filter((p) => p.gender === "women" && ["stitched", "dresses", "kurtas", "co-ord-sets"].includes(p.subcategorySlug))
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr);
      const shawls = activeProducts
        .filter((p) => p.gender === "women" && p.subcategorySlug === "winter-wear")
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr);
      const shoes = activeProducts
        .filter((p) => p.categorySlug === "footwear" && (p.gender === "women" || p.gender === "unisex"))
        .sort((a, b) => a.currentPricePkr - b.currentPricePkr);

      let bestCombo: { dress: ProductRecord; shawl: ProductRecord; shoe: ProductRecord; total: number } | null = null;
      for (const dress of dresses) {
        for (const shawl of shawls) {
          for (const shoe of shoes) {
            const total = dress.currentPricePkr + shawl.currentPricePkr + shoe.currentPricePkr;
            if (total <= budget) {
              if (!bestCombo || total > bestCombo.total) {
                bestCombo = { dress, shawl, shoe, total };
              }
            }
          }
        }
      }

      if (bestCombo) {
        const picks = [
          toPick(bestCombo.dress, "Outfit Base"),
          toPick(bestCombo.shawl, "Winter Wrap"),
          toPick(bestCombo.shoe, "Footwear"),
        ];
        const remaining = budget - bestCombo.total;
        return {
          mode: "outfit_builder",
          answer: [
            `Here is a verified women's ${isWinter ? "winter " : ""}outfit under ${formatPkr(budget)} from current indexed stock:`,
            `• Outfit: ${bestCombo.dress.brandName} ${bestCombo.dress.title} — ${formatPkr(bestCombo.dress.currentPricePkr)}`,
            `• Winter Shawl: ${bestCombo.shawl.brandName} ${bestCombo.shawl.title} — ${formatPkr(bestCombo.shawl.currentPricePkr)}`,
            `• Footwear: ${bestCombo.shoe.brandName} ${bestCombo.shoe.title} — ${formatPkr(bestCombo.shoe.currentPricePkr)}`,
            `Combined Total: ${formatPkr(bestCombo.total)} (${formatPkr(remaining)} below budget).`,
          ].join("\n"),
          picks,
          totalBreakdownPkr: bestCombo.total,
          remainingBudgetPkr: remaining,
          followUpSuggestions: [
            "Show women's stitched dresses under Rs. 4,000",
            "What is Khaadi vs Sapphire's best deal right now?",
          ],
        };
      }
    }
  }

  // 2. Brand Comparison
  const mentionedBrands = brands.filter((b) => {
    const tokens = [b.name.toLowerCase(), b.slug.replace(/-/g, " ")];
    if (b.slug === "ideas-gul-ahmed") tokens.push("ideas", "gul ahmed");
    if (b.slug === "junaid-jamshed") tokens.push("junaid jamshed");
    return tokens.some((t) => lower.includes(t));
  });

  if (/\bcompare\b|\bvs\b|\bversus\b|\bbetter\b/i.test(q) && mentionedBrands.length >= 2) {
    const [b1, b2] = mentionedBrands;
    const b1Prods = activeProducts.filter((p) => p.brandSlug === b1.slug);
    const b2Prods = activeProducts.filter((p) => p.brandSlug === b2.slug);
    const b1Offers = activeOffers.filter((o) => o.brandSlug === b1.slug);
    const b2Offers = activeOffers.filter((o) => o.brandSlug === b2.slug);

    const avgDisc = (list: ProductRecord[]) =>
      list.length ? Math.round(list.reduce((s, p) => s + p.discountPercent, 0) / list.length) : 0;

    const topPicks = [
      ...b1Prods.slice(0, 2).map((p) => toPick(p, b1.name)),
      ...b2Prods.slice(0, 2).map((p) => toPick(p, b2.name)),
    ];

    return {
      mode: "brand_comparison",
      answer: [
        `Live catalog comparison: **${b1.name}** vs **${b2.name}**:`,
        `• **${b1.name}**: ${b1Offers.length} active verified offer(s), average indexed discount ${avgDisc(b1Prods)}%. ${b1Offers[0] ? `Headline: ${b1Offers[0].title}.` : ""}`,
        `• **${b2.name}**: ${b2Offers.length} active verified offer(s), average indexed discount ${avgDisc(b2Prods)}%. ${b2Offers[0] ? `Headline: ${b2Offers[0].title}.` : ""}`,
        `Check the top verified picks below to compare fabrics, Deal Scores, and verified prices side-by-side.`,
      ].join("\n"),
      picks: topPicks,
      followUpSuggestions: [
        `Show all active deals from ${b1.name}`,
        `Show all active deals from ${b2.name}`,
      ],
    };
  }

  // 3. Current Sales / Bank Offers / Offer Conditions Inquiry
  if (/\bwhich brands\b|\bcurrent sales\b|\bbank\b|\bwallet\b|\bvoucher\b|\bpromo code\b|\bconditions\b/i.test(q)) {
    const parsed = parseNaturalLanguageQuery(q);
    let relevantOffers = activeOffers;
    if (parsed.interpretedFilters.offerType) {
      relevantOffers = activeOffers.filter((o) => o.offerType === parsed.interpretedFilters.offerType);
    } else if (/\bsale\b|\bwinter\b/i.test(q)) {
      relevantOffers = activeOffers.filter((o) => o.isFeaturedSale || (o.discountPercent ?? 0) >= 20);
    }

    if (relevantOffers.length > 0) {
      const lines = relevantOffers.slice(0, 5).map(
        (o) =>
          `• **${o.sourceBrand}** (${OFFER_TYPE_CATALOG[o.offerType].shortLabel}): ${o.title}${o.promoCode ? ` [Code: ${o.promoCode}]` : ""} — *${o.conditions}*`
      );
      const matchingProds = activeProducts
        .filter((p) => relevantOffers.some((o) => o.brandSlug === p.brandSlug))
        .slice(0, 4)
        .map((p) => toPick(p));

      return {
        mode: "sales_brief",
        answer: [
          `Here are the verified active promotions currently indexed on DEALORA:`,
          ...lines,
        ].join("\n"),
        picks: matchingProds,
        followUpSuggestions: [
          "Find women's stitched dresses under Rs. 4,000",
          "Build a winter outfit under Rs. 10,000",
        ],
      };
    }
  }

  // 4. General Catalog-Grounded Natural-Language Search
  const searchResult = queryProducts(activeProducts, activeOffers, {
    q,
    sort: "best_value",
    pageSize: 4,
  });

  if (searchResult.items.length > 0) {
    const picks = searchResult.items.map((p) => toPick(p));
    const lines = searchResult.items.map(
      (p) =>
        `• **${p.brandName} — ${p.title}**: ${formatPkr(p.currentPricePkr)}${p.discountPercent > 0 ? ` (down from ${formatPkr(p.originalPricePkr)}, ${p.discountPercent}% off)` : ""} · Deal Score ${p.dealScore.total}/100`
    );

    return {
      mode: "catalog_search",
      answer: [
        `Based on DEALORA's verified catalog (${searchResult.total} matching item${searchResult.total > 1 ? "s" : ""}):`,
        ...lines,
      ].join("\n"),
      picks,
      followUpSuggestions: [
        "Which of these has the biggest price drop?",
        "Show me alternatives under Rs. 3,500",
      ],
    };
  }

  // 5. Transparent Unavailable Notice (Never fabricate items!)
  return {
    mode: "unavailable_notice",
    answer: `I searched DEALORA's verified Pakistani catalog for "${q}" and could not find matching indexed items right now. DEALORA currently prioritizes Fashion, Footwear, Bags & Accessories, Skincare/Fragrances, Kids, and Home Linen from 14 verified retailers — if you are looking for electronics, groceries, or an unsupported retailer, that feed has not been onboarded yet.`,
    picks: [],
    dataLimitations: "No indexed catalog match found; DEALORA does not fabricate unverified listings.",
    followUpSuggestions: [
      "I need a complete winter outfit under Rs. 10,000",
      "Which brands currently have winter sales?",
      "Show me sneakers under Rs. 6,000",
    ],
  };
}
