export type OfferCategoryType =
  | "percentage_discount"
  | "flat_discount"
  | "bogo_free"
  | "bogo_discount"
  | "bundle_offer"
  | "multi_buy"
  | "bank_card_offer"
  | "wallet_promo"
  | "free_delivery"
  | "clearance_sale"
  | "flash_sale"
  | "end_of_season"
  | "mid_season"
  | "eid_sale"
  | "ramadan_promo"
  | "independence_day"
  | "shopping_event"
  | "limited_time"
  | "exclusive_online"
  | "promo_code"
  | "new_customer"
  | "loyalty_membership"
  | "gift_with_purchase"
  | "collection_launch";

export type VerificationStatus =
  | "verified"
  | "unverified"
  | "expired"
  | "unable_to_verify";

export type DataOrigin = "live_source" | "cached_snapshot" | "dev_seed";

export type StaleStatus = "fresh" | "stale" | "dev_seed";

export type LiveFeedLabel =
  | "Just Added"
  | "Recently Updated"
  | "Ending Soon"
  | "Price Dropped"
  | "New Arrival"
  | "Limited Time"
  | "Verified Offer";

export type GenderTarget = "men" | "women" | "kids" | "unisex";

export type AvailabilityStatus = "in_stock" | "low_stock" | "out_of_stock" | "returning_soon";

export type SourceFeedType =
  | "official_json_feed"
  | "partner_api"
  | "sitemap_structured"
  | "scheduled_monitor";

export type ConnectorHealth = "healthy" | "degraded" | "rate_limited" | "unreachable";

export interface OfferTypeMetadata {
  id: OfferCategoryType;
  label: string;
  shortLabel: string;
  description: string;
  group: "discount" | "bundle" | "payment" | "seasonal" | "exclusivity";
}

export interface CategorySubitem {
  slug: string;
  name: string;
  keywords: string[];
}

export interface CategoryNode {
  slug: string;
  name: string;
  description: string;
  priority: "primary" | "secondary";
  accentColor: string;
  subcategories: CategorySubitem[];
}

export interface PricePoint {
  date: string;
  pricePkr: number;
  note?: string;
}

export interface DealScoreBreakdown {
  total: number;
  discountDepthScore: number;
  historicalValueScore: number;
  verificationTrustScore: number;
  demandAndStockScore: number;
  explanation: string;
}

export interface OfferRecord {
  id: string;
  brandSlug: string;
  sourceBrand: string;
  title: string;
  summary: string;
  offerType: OfferCategoryType;
  discountPercent?: number;
  flatDiscountPkr?: number;
  promoCode?: string;
  bankOrWalletPartner?: string;
  minSpendPkr?: number;
  conditions: string;
  sourceUrl: string;
  discoveredAt: string;
  lastVerifiedAt: string;
  expiresAt: string | null;
  verificationStatus: VerificationStatus;
  dataOrigin: DataOrigin;
  isExclusive: boolean;
  isFeaturedSale: boolean;
  collectionName?: string;
  categories: string[];
  applicableProductIds?: string[];
}

export interface ProductRecord {
  id: string;
  sku: string;
  brandSlug: string;
  brandName: string;
  title: string;
  slug: string;
  description: string;
  categorySlug: string;
  subcategorySlug: string;
  gender: GenderTarget;
  currentPricePkr: number;
  originalPricePkr: number;
  discountPercent: number;
  priceHistory: PricePoint[];
  availability: AvailabilityStatus;
  isNewArrival: boolean;
  seasonTag?: string;
  collectionName?: string;
  offerId?: string;
  offerType?: OfferCategoryType;
  verificationStatus: VerificationStatus;
  dataOrigin: DataOrigin;
  sourceUrl: string;
  imageUrl?: string;
  discoveredAt: string;
  lastUpdatedAt: string;
  lastVerifiedAt: string;
  expiresAt: string | null;
  returningToStockAt?: string | null;
  imagePalette: {
    bg: string;
    accent: string;
    pattern: "weave" | "stripe" | "geometric" | "minimal" | "botanical";
  };
  imageLabel: string;
  attributes: {
    fabricOrMaterial?: string;
    color?: string;
    fitOrStyle?: string;
    sizes?: string[];
  };
  baseViews: number;
  baseSaves: number;
  comparableGroupId?: string;
}

export interface BrandRecord {
  slug: string;
  name: string;
  monogram: string;
  accentHex: string;
  tagline: string;
  description: string;
  officialWebsite: string;
  headquarters: string;
  foundedYear: number;
  categories: string[];
  feedType: SourceFeedType;
  refreshIntervalMinutes: number;
  lastSyncedAt: string;
  lastSuccessfulSyncAt?: string;
  consecutiveFailures?: number;
  connectorHealth: ConnectorHealth;
  rateLimitPolicy: string;
  supportsRealtimeEvents: boolean;
  verificationRate: number;
  dataOrigin: DataOrigin;
}

export interface LiveUpdateEvent {
  id: string;
  timestamp: string;
  eventType:
    | "new_sale"
    | "new_promotion"
    | "new_product"
    | "price_drop"
    | "expiring_soon"
    | "back_in_stock"
    | "new_collection"
    | "new_brand"
    | "availability_change"
    | "campaign_launch";
  label: LiveFeedLabel;
  brandSlug: string;
  brandName: string;
  title: string;
  detail: string;
  targetHref: string;
  verificationStatus: VerificationStatus;
  sourceNote: string;
}

export interface SyncRunLog {
  id: string;
  brandSlug: string;
  brandName: string;
  startedAt: string;
  completedAt: string;
  status: "success" | "partial" | "failed" | "rate_limited";
  productsChecked: number;
  productsUpdated: number;
  priceDropsDetected: number;
  offersVerified: number;
  offersExpired: number;
  duplicatesSkipped: number;
  attempts: number;
  message: string;
}

export interface SearchFilters {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  gender?: GenderTarget | "all";
  minPrice?: number;
  maxPrice?: number;
  minDiscount?: number;
  offerType?: OfferCategoryType | "all";
  availability?: AvailabilityStatus | "all";
  minDealScore?: number;
  newArrivalsOnly?: boolean;
  onSaleOnly?: boolean;
  expiringWithinDays?: number;
  verification?: VerificationStatus | "all";
  sort?:
    | "best_value"
    | "biggest_drop"
    | "price_asc"
    | "price_desc"
    | "newest"
    | "ending_soon"
    | "trending";
  page?: number;
  pageSize?: number;
}

export interface ParsedSearchIntent {
  rawQuery: string;
  cleanedKeywords: string[];
  interpretedFilters: Partial<SearchFilters>;
  pills: Array<{ label: string; key: string; value: string }>;
  intentSummary: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "shopper" | "admin";
  tokenVersion: number;
  createdAt: string;
}

export type PublicUser = Pick<UserAccount, "id" | "name" | "email" | "role" | "createdAt">;

export interface UserSession {
  id: string;
  userId: string;
  tokenVersion: number;
  expiresAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface PriceAlert {
  id: string;
  userId: string;
  productId: string;
  targetPricePkr: number;
  createdAt: string;
  triggered: boolean;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  href: string;
  createdAt: string;
  read: boolean;
  kind: "price_drop" | "brand_update" | "expiring" | "system";
}
