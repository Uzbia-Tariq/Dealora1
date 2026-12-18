import { NextResponse } from "next/server";
import { repoGetLastGlobalSyncAt, repoGetLiveEvents, repoGetOffers } from "@/lib/store";

export async function GET() {
  const [lastGlobalSyncAt, events, offers] = await Promise.all([
    repoGetLastGlobalSyncAt(),
    repoGetLiveEvents(24),
    repoGetOffers(),
  ]);
  return NextResponse.json({
    lastGlobalSyncAt,
    events,
    activeOffersCount: offers.filter((o) => o.verificationStatus === "verified").length,
  });
}
