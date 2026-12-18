/**
 * Standalone DEALORA Scheduled Synchronization Worker
 * For container / PM2 / systemd deployments: runs due retailer connectors every 5 minutes
 * using PostgreSQL distributed sync_locks so multiple workers never collide.
 */
import { getPersistenceStatus, triggerBrandOrGlobalSync } from "@/lib/store";

const POLL_MS = 5 * 60 * 1000;

async function runCycle() {
  const status = getPersistenceStatus();
  if (!status.ready) {
    console.error("[dealora-worker] Persistence not ready (missing DATABASE_URL in production).");
    return;
  }
  const started = Date.now();
  try {
    const res = await triggerBrandOrGlobalSync(undefined, true);
    if (res.skippedDueToLock) {
      console.log("[dealora-worker] Skipped cycle — another worker holds sync lock.");
      return;
    }
    const ok = res.logs.filter((l) => l.status === "success").length;
    const failed = res.logs.filter((l) => l.status === "failed" || l.status === "rate_limited").length;
    console.log(
      `[dealora-worker] Cycle finished in ${Date.now() - started}ms: ${res.logs.length} due brand(s) checked (${ok} ok, ${failed} failed/rate-limited).`
    );
  } catch (err) {
    console.error("[dealora-worker] Unexpected cycle error:", err);
  }
}

async function main() {
  console.log("[dealora-worker] Starting scheduled synchronization loop...");
  await runCycle();
  setInterval(runCycle, POLL_MS);
}

main();
