import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/requestAuth";
import { verifySameOrigin } from "@/lib/security";
import {
  repoGetBrands,
  repoGetLastGlobalSyncAt,
  repoGetSyncLogs,
  triggerBrandOrGlobalSync,
} from "@/lib/store";
import { getBrandScheduleSnapshots } from "@/lib/sync/scheduler";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required to inspect connector telemetry and sync logs." },
      { status: 403 }
    );
  }
  const [lastGlobalSyncAt, brands, logs] = await Promise.all([
    repoGetLastGlobalSyncAt(),
    repoGetBrands(),
    repoGetSyncLogs(60),
  ]);
  return NextResponse.json({
    lastGlobalSyncAt,
    brands,
    schedules: getBrandScheduleSnapshots(brands),
    logs,
  });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required to trigger manual synchronization." },
      { status: 403 }
    );
  }
  const body = (await req.json().catch(() => ({}))) as {
    brandSlug?: string;
    onlyDue?: boolean;
  };
  const result = await triggerBrandOrGlobalSync(body.brandSlug, Boolean(body.onlyDue));
  return NextResponse.json(result);
}
