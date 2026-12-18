import { computeStaleStatus } from "@/lib/format";
import { BrandRecord } from "@/types/dealora";

export interface ScheduleSnapshot {
  brandSlug: string;
  brandName: string;
  refreshIntervalMinutes: number;
  lastSyncedAt: string;
  nextDueAt: string;
  isDue: boolean;
  staleStatus: ReturnType<typeof computeStaleStatus>["status"];
  overdueMinutes: number;
}

export function getBrandScheduleSnapshots(
  brands: BrandRecord[],
  nowMs = Date.now()
): ScheduleSnapshot[] {
  return brands.map((b) => {
    const lastMs = new Date(b.lastSyncedAt).getTime();
    const intervalMs = b.refreshIntervalMinutes * 60 * 1000;
    const nextDueMs = Number.isNaN(lastMs) ? nowMs : lastMs + intervalMs;
    const stale = computeStaleStatus(b.lastSyncedAt, b.refreshIntervalMinutes, b.dataOrigin, nowMs);

    return {
      brandSlug: b.slug,
      brandName: b.name,
      refreshIntervalMinutes: b.refreshIntervalMinutes,
      lastSyncedAt: b.lastSyncedAt,
      nextDueAt: new Date(nextDueMs).toISOString(),
      isDue: b.dataOrigin === "dev_seed" || nowMs >= nextDueMs,
      staleStatus: stale.status,
      overdueMinutes: stale.overdueMinutes,
    };
  });
}

export function getDueBrandSlugs(brands: BrandRecord[], nowMs = Date.now()): string[] {
  return getBrandScheduleSnapshots(brands, nowMs)
    .filter((s) => s.isDue)
    .map((s) => s.brandSlug);
}
