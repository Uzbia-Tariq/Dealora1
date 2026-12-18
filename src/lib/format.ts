import { DataOrigin, LiveFeedLabel, ProductRecord, StaleStatus, VerificationStatus } from "@/types/dealora";

export function formatPkr(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-PK")}`;
}

export function formatRelativeTime(isoDate: string, nowMs = Date.now()): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return "Unknown";
  const diffSec = Math.round((nowMs - ts) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 14) return `${diffDay}d ago`;
  return new Date(isoDate).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatExpiryCountdown(expiresAt: string | null, nowMs = Date.now()): string | null {
  if (!expiresAt) return null;
  const ts = new Date(expiresAt).getTime();
  if (Number.isNaN(ts)) return null;
  const diffMs = ts - nowMs;
  if (diffMs <= 0) return "Expired";
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 24) {
    const mins = Math.max(1, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));
    return `Ends in ${hours}h ${mins}m`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `Ends in ${days}d ${remHours}h`;
}

export function formatTimestampLabel(isoDate: string): string {
  return new Date(isoDate).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Derive strictly truth-backed UI labels from underlying product timestamps,
 * price history, expiration dates, and verification status.
 */
export function deriveLiveLabels(
  product: ProductRecord,
  nowMs = new Date("2026-12-17T17:30:00.000Z").getTime()
): LiveFeedLabel[] {
  const labels: LiveFeedLabel[] = [];
  const discoveredMs = new Date(product.discoveredAt).getTime();
  const updatedMs = new Date(product.lastUpdatedAt).getTime();
  const expiresMs = product.expiresAt ? new Date(product.expiresAt).getTime() : null;

  if (product.verificationStatus === "verified") {
    labels.push("Verified Offer");
  }

  if (product.isNewArrival && nowMs - discoveredMs <= 7 * 24 * 60 * 60 * 1000) {
    labels.push("New Arrival");
  }

  if (nowMs - discoveredMs <= 48 * 60 * 60 * 1000) {
    labels.push("Just Added");
  } else if (nowMs - updatedMs <= 12 * 60 * 60 * 1000) {
    labels.push("Recently Updated");
  }

  if (product.priceHistory.length >= 2) {
    const prev = product.priceHistory[product.priceHistory.length - 2].pricePkr;
    const curr = product.currentPricePkr;
    if (curr < prev) {
      labels.push("Price Dropped");
    }
  }

  if (expiresMs && expiresMs > nowMs && expiresMs - nowMs <= 72 * 60 * 60 * 1000) {
    labels.push("Ending Soon");
  } else if (expiresMs && expiresMs > nowMs && expiresMs - nowMs <= 7 * 24 * 60 * 60 * 1000) {
    labels.push("Limited Time");
  }

  return labels;
}

export function verificationBadgeMeta(status: VerificationStatus): {
  label: string;
  tone: "emerald" | "amber" | "red" | "slate";
  detail: string;
} {
  switch (status) {
    case "verified":
      return {
        label: "Verified",
        tone: "emerald",
        detail: "Confirmed directly against retailer source",
      };
    case "unverified":
      return {
        label: "Unverified",
        tone: "amber",
        detail: "Detected from secondary feed; awaiting confirmation",
      };
    case "expired":
      return {
        label: "Expired",
        tone: "slate",
        detail: "Promotion window has ended",
      };
    case "unable_to_verify":
      return {
        label: "Unable to Verify",
        tone: "red",
        detail: "Retailer source temporarily slow or inaccessible",
      };
  }
}

export function computeStaleStatus(
  lastSyncedAt: string,
  refreshIntervalMinutes: number,
  dataOrigin: DataOrigin,
  nowMs = Date.now()
): { status: StaleStatus; overdueMinutes: number } {
  if (dataOrigin === "dev_seed") {
    return { status: "dev_seed", overdueMinutes: 0 };
  }
  const syncedMs = new Date(lastSyncedAt).getTime();
  if (Number.isNaN(syncedMs)) {
    return { status: "stale", overdueMinutes: refreshIntervalMinutes };
  }
  const ageMinutes = Math.round((nowMs - syncedMs) / 60000);
  const staleThreshold = Math.max(30, refreshIntervalMinutes * 2);
  if (ageMinutes > staleThreshold) {
    return { status: "stale", overdueMinutes: ageMinutes - staleThreshold };
  }
  return { status: "fresh", overdueMinutes: 0 };
}

export function dataOriginMeta(origin: DataOrigin): {
  label: string;
  tone: "emerald" | "amber" | "slate";
} {
  switch (origin) {
    case "live_source":
      return { label: "Live Source", tone: "emerald" };
    case "cached_snapshot":
      return { label: "Cached Snapshot", tone: "amber" };
    case "dev_seed":
      return { label: "Dev Sample", tone: "slate" };
  }
}
