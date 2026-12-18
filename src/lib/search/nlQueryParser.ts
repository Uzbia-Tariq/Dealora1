import { BRANDS } from "@/data/brands";
import { CATEGORY_TREE, OFFER_TYPE_CATALOG } from "@/data/categories";
import { OfferCategoryType, ParsedSearchIntent, SearchFilters } from "@/types/dealora";

const OFFER_SYNONYMS: Array<{ patterns: RegExp[]; type: OfferCategoryType }> = [
  { patterns: [/\bbuy one get one\b/i, /\bbogo\b/i, /\bbuy 1 get 1\b/i], type: "bogo_free" },
  { patterns: [/\bbogo.*50\b/i, /\bsecond at\b/i], type: "bogo_discount" },
  { patterns: [/\bflash sale\b/i, /\bflash\b/i], type: "flash_sale" },
  { patterns: [/\bclearance\b/i], type: "clearance_sale" },
  { patterns: [/\bend of season\b/i, /\beos\b/i], type: "end_of_season" },
  { patterns: [/\bmid[- ]season\b/i], type: "mid_season" },
  { patterns: [/\bbank\b/i, /\bhbl\b/i, /\bmeezan\b/i, /\bcard\b/i], type: "bank_card_offer" },
  { patterns: [/\bwallet\b/i, /\bsadapay\b/i, /\bnayapay\b/i, /\bjazzcash\b/i, /\beasypaisa\b/i], type: "wallet_promo" },
  { patterns: [/\bfree delivery\b/i, /\bfree shipping\b/i], type: "free_delivery" },
  { patterns: [/\bvoucher\b/i, /\bpromo code\b/i, /\bcoupon\b/i], type: "promo_code" },
  { patterns: [/\bmulti[- ]buy\b/i, /\bany 2\b/i], type: "multi_buy" },
  { patterns: [/\bbundle\b/i, /\bgift\b/i], type: "gift_with_purchase" },
];

const STOP_WORDS = new Set([
  "find",
  "show",
  "me",
  "the",
  "latest",
  "offers",
  "offer",
  "deals",
  "deal",
  "offering",
  "from",
  "with",
  "which",
  "brands",
  "brand",
  "currently",
  "have",
  "having",
  "are",
  "running",
  "in",
  "on",
  "for",
  "and",
  "or",
  "under",
  "below",
  "less",
  "than",
  "rs",
  "pkr",
  "between",
  "to",
  "best",
  "value",
  "cheap",
  "cheapest",
  "price",
  "need",
  "a",
  "an",
  "complete",
  "give",
]);

function parseNumberToken(token: string): number {
  const clean = token.replace(/,/g, "").trim().toLowerCase();
  if (clean.endsWith("k")) {
    return Math.round(parseFloat(clean.slice(0, -1)) * 1000);
  }
  return Math.round(parseFloat(clean));
}

export function parseNaturalLanguageQuery(rawQuery: string): ParsedSearchIntent {
  const q = rawQuery.trim();
  const interpretedFilters: Partial<SearchFilters> = {};
  const pills: Array<{ label: string; key: string; value: string }> = [];
  const consumedTokens = new Set<string>();

  if (!q) {
    return {
      rawQuery: "",
      cleanedKeywords: [],
      interpretedFilters,
      pills,
      intentSummary: "Showing all verified products",
    };
  }

  // 1. Parse budget constraints ("under Rs. 4,000", "below 6000", "under 10k", "between 2000 and 5000")
  const betweenMatch = q.match(/between\s+(?:rs\.?|pkr)?\s*([\d,]+k?)\s+(?:and|to|-)\s+(?:rs\.?|pkr)?\s*([\d,]+k?)/i);
  if (betweenMatch) {
    const minP = parseNumberToken(betweenMatch[1]);
    const maxP = parseNumberToken(betweenMatch[2]);
    if (!Number.isNaN(minP) && !Number.isNaN(maxP)) {
      interpretedFilters.minPrice = Math.min(minP, maxP);
      interpretedFilters.maxPrice = Math.max(minP, maxP);
      pills.push({
        label: `Rs. ${interpretedFilters.minPrice.toLocaleString()} – Rs. ${interpretedFilters.maxPrice.toLocaleString()}`,
        key: "priceRange",
        value: `${interpretedFilters.minPrice}-${interpretedFilters.maxPrice}`,
      });
    }
  } else {
    const underMatch = q.match(/(?:under|below|less than|within|max)\s+(?:rs\.?|pkr)?\s*([\d,]+k?)/i);
    if (underMatch) {
      const maxP = parseNumberToken(underMatch[1]);
      if (!Number.isNaN(maxP) && maxP > 0) {
        interpretedFilters.maxPrice = maxP;
        pills.push({ label: `Under Rs. ${maxP.toLocaleString()}`, key: "maxPrice", value: String(maxP) });
      }
    }
  }

  // 2. Parse gender
  if (/\bwomen'?s?\b|\bladies\b|\bfemale\b/i.test(q)) {
    interpretedFilters.gender = "women";
    pills.push({ label: "Women", key: "gender", value: "women" });
    consumedTokens.add("women");
    consumedTokens.add("womens");
    consumedTokens.add("ladies");
  } else if (/\bmen'?s?\b|\bgents\b|\bmale\b/i.test(q)) {
    interpretedFilters.gender = "men";
    pills.push({ label: "Men", key: "gender", value: "men" });
    consumedTokens.add("men");
    consumedTokens.add("mens");
    consumedTokens.add("gents");
  } else if (/\bkids\b|\bboys\b|\bgirls\b|\bbaby\b/i.test(q)) {
    interpretedFilters.gender = "kids";
    pills.push({ label: "Kids", key: "gender", value: "kids" });
    consumedTokens.add("kids");
    consumedTokens.add("boys");
    consumedTokens.add("girls");
    consumedTokens.add("baby");
  }

  // 3. Parse brands (supports multiple brands like "Khaadi and Sapphire")
  const matchedBrandSlugs: string[] = [];
  for (const brand of BRANDS) {
    const aliases = [brand.name.toLowerCase(), brand.slug.replace(/-/g, " ")];
    if (brand.slug === "ideas-gul-ahmed") aliases.push("ideas", "gul ahmed");
    if (brand.slug === "junaid-jamshed") aliases.push("j.", "junaid jamshed");
    if (brand.slug === "bata-pakistan") aliases.push("bata");
    if (brand.slug === "bonanza-satrangi") aliases.push("bonanza", "satrangi");

    if (
      aliases.some(
        (a) =>
          new RegExp(`\\b${a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(q) ||
          (a === "j." && /\bj\.\b/i.test(q))
      )
    ) {
      matchedBrandSlugs.push(brand.slug);
      pills.push({ label: `Brand: ${brand.name}`, key: "brand", value: brand.slug });
      aliases.forEach((a) => a.split(/\s+/).forEach((tok) => consumedTokens.add(tok)));
    }
  }
  if (matchedBrandSlugs.length > 0) {
    interpretedFilters.brand = matchedBrandSlugs.join(",");
  }

  // 4. Parse explicit Category & Subcategory
  for (const cat of CATEGORY_TREE) {
    if (new RegExp(`\\b${cat.name.toLowerCase()}\\b`, "i").test(q)) {
      if (!interpretedFilters.category) {
        interpretedFilters.category = cat.slug;
        pills.push({ label: cat.name, key: "category", value: cat.slug });
        cat.name.toLowerCase().split(/\s+/).forEach((w) => consumedTokens.add(w));
      }
    }
  }

  const orderedCats = [...CATEGORY_TREE].sort((a, b) => {
    if (a.slug === interpretedFilters.gender) return -1;
    if (b.slug === interpretedFilters.gender) return 1;
    if (a.slug === "footwear") return -1;
    if (b.slug === "footwear") return 1;
    return 0;
  });

  for (const cat of orderedCats) {
    for (const sub of cat.subcategories) {
      const hit =
        new RegExp(`\\b${sub.name.toLowerCase()}\\b`, "i").test(q) ||
        sub.keywords.some((kw) => new RegExp(`\\b${kw.toLowerCase()}s?\\b`, "i").test(q));
      if (hit) {
        if (
          interpretedFilters.gender &&
          cat.slug !== interpretedFilters.gender &&
          cat.slug !== "footwear" &&
          cat.slug !== "bags-accessories"
        ) {
          continue;
        }
        if (!interpretedFilters.subcategory) {
          interpretedFilters.subcategory = sub.slug;
          pills.push({ label: sub.name, key: "subcategory", value: sub.slug });
          sub.name.toLowerCase().split(/\s+/).forEach((w) => consumedTokens.add(w));
          sub.keywords.forEach((kw) =>
            kw.toLowerCase().split(/\s+/).forEach((w) => {
              consumedTokens.add(w);
              consumedTokens.add(`${w}s`);
            })
          );
        }
      }
    }
  }

  // 5. Parse Offer Types & Sales intent
  for (const entry of OFFER_SYNONYMS) {
    const matchedPattern = entry.patterns.find((re) => re.test(q));
    if (matchedPattern) {
      interpretedFilters.offerType = entry.type;
      pills.push({
        label: OFFER_TYPE_CATALOG[entry.type].shortLabel,
        key: "offerType",
        value: entry.type,
      });
      const hitSlice = q.match(matchedPattern)?.[0]?.toLowerCase() ?? "";
      hitSlice.split(/\s+/).forEach((w) => consumedTokens.add(w));
      break;
    }
  }

  if (/\bsale\b|\bsales\b|\bdiscounted\b|\bdeals?\b/i.test(q)) {
    interpretedFilters.onSaleOnly = true;
    pills.push({ label: "Active Sale / Discount", key: "onSaleOnly", value: "true" });
    consumedTokens.add("sale");
    consumedTokens.add("sales");
    consumedTokens.add("discounted");
  }

  if (/\bnew arrivals?\b|\bjust launched\b|\blatest collection\b/i.test(q)) {
    interpretedFilters.newArrivalsOnly = true;
    pills.push({ label: "New Arrivals", key: "newArrivalsOnly", value: "true" });
    consumedTokens.add("new");
    consumedTokens.add("arrival");
    consumedTokens.add("arrivals");
  }

  // 6. Ranking Intent
  if (/\bbest value\b|\bworth\b/i.test(q)) {
    interpretedFilters.sort = "best_value";
    pills.push({ label: "Sort: Best Value", key: "sort", value: "best_value" });
  } else if (/\bcheapest\b|\blowest price\b/i.test(q)) {
    interpretedFilters.sort = "price_asc";
    pills.push({ label: "Sort: Lowest Price", key: "sort", value: "price_asc" });
  } else if (/\bbiggest drop\b|\bhighest discount\b/i.test(q)) {
    interpretedFilters.sort = "biggest_drop";
    pills.push({ label: "Sort: Biggest Drop", key: "sort", value: "biggest_drop" });
  } else if (/\blatest\b|\bnewest\b/i.test(q)) {
    interpretedFilters.sort = "newest";
  }

  // 7. Cleaned remaining keywords for fuzzy text match
  const cleanedKeywords = q
    .toLowerCase()
    .replace(/rs\.?\s*[\d,]+k?/gi, " ")
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 2 &&
        !STOP_WORDS.has(w) &&
        !consumedTokens.has(w) &&
        !/^\d+$/.test(w)
    );

  const intentSummary =
    pills.length > 0
      ? `Interpreted ${pills.length} filter${pills.length > 1 ? "s" : ""} from your search`
      : `Searching indexed catalog for "${q}"`;

  return {
    rawQuery: q,
    cleanedKeywords,
    interpretedFilters,
    pills,
    intentSummary,
  };
}
