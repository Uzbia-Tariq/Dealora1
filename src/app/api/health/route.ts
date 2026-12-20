import { NextResponse } from "next/server";
import { checkPostgresHealth } from "@/lib/db/postgres";
import { getPersistenceStatus, repoGetCatalogSnapshot } from "@/lib/store";
import { getBrandScheduleSnapshots } from "@/lib/sync/scheduler";

export async function GET() {
  const persistence = getPersistenceStatus();
  const pgHealth = persistence.backend === "postgres" ? await checkPostgresHealth() : null;
  const { brands, offers, products, lastGlobalSyncAt } = await repoGetCatalogSnapshot();
  const schedules = getBrandScheduleSnapshots(brands);

  const healthyConnectors = brands.filter((b) => b.connectorHealth === "healthy").length;
  const liveOriginBrands = brands.filter((b) => b.dataOrigin === "live_source").length;
  const staleBrands = schedules.filter((s) => s.staleStatus === "stale").length;

  return NextResponse.json({
    status: persistence.ready && (pgHealth === null || pgHealth.connected) ? "ok" : "degraded_persistence",
    platform: "DEALORA",
    persistence: {
      ...persistence,
      postgresConnected: pgHealth?.connected ?? false,
      postgresStatus: pgHealth ? (pgHealth.connected ? "connected" : "unreachable") : "not_configured",
    },
    lastGlobalSyncAt,
    brandsTotal: brands.length,
    healthyConnectors,
    liveOriginBrands,
    staleBrands,
    activeVerifiedOffers: offers.filter((o) => o.verificationStatus === "verified").length,
    indexedProducts: products.length,
  });
}
