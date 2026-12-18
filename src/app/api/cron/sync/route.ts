import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getPersistenceStatus, triggerBrandOrGlobalSync } from "@/lib/store";

function isAuthorizedCron(req: NextRequest): boolean {
  const configured =
    process.env.DEALORA_SYNC_CRON_SECRET?.trim() || process.env.CRON_SECRET?.trim();
  if (!configured || configured.length < 16) return false;
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || token.length !== configured.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(configured));
}

async function handleCronSync(req: NextRequest) {
  if (!isAuthorizedCron(req)) {
    return NextResponse.json({ error: "Unauthorized scheduled sync trigger." }, { status: 401 });
  }
  if (!getPersistenceStatus().ready) {
    return NextResponse.json(
      { error: "Production database (DATABASE_URL) is not configured." },
      { status: 503 }
    );
  }
  const result = await triggerBrandOrGlobalSync(undefined, true);
  return NextResponse.json({
    ok: true,
    skippedDueToLock: Boolean(result.skippedDueToLock),
    syncedConnectors: result.logs.length,
    failedConnectors: result.logs.filter((l) => l.status === "failed").length,
    rateLimitedConnectors: result.logs.filter((l) => l.status === "rate_limited").length,
    lastGlobalSyncAt: result.lastGlobalSyncAt,
  });
}

// Vercel Cron invokes GET; external schedulers/workers invoke POST
export async function GET(req: NextRequest) {
  return handleCronSync(req);
}

export async function POST(req: NextRequest) {
  return handleCronSync(req);
}
