import React from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getCurrentUser } from "@/lib/requestAuth";
import {
  getPersistenceStatus,
  repoGetCatalogSnapshot,
  repoGetLastGlobalSyncAt,
  repoGetSyncLogs,
} from "@/lib/store";
import { getBrandScheduleSnapshots } from "@/lib/sync/scheduler";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  const persistence = getPersistenceStatus();

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="editorial-card p-8 text-center">
          <Lock className="mx-auto h-9 w-9 text-terracotta-600" />
          <h1 className="mt-3 font-serif text-2xl font-bold text-ink">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slateMuted">
            Connector rate-limit telemetry, synchronization audit logs, and offer verification
            controls are restricted to authenticated DEALORA operations administrators.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              href="/account"
              className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-xs font-bold text-ink hover:bg-stone-50"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const [snapshot, syncLogs, lastGlobalSyncAt] = await Promise.all([
    repoGetCatalogSnapshot(),
    repoGetSyncLogs(60),
    repoGetLastGlobalSyncAt(),
  ]);
  const schedules = getBrandScheduleSnapshots(snapshot.brands);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 space-y-6">
      <div className="border-b border-stone-200 pb-6">
        <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
          Operations &amp; Live Data Architecture
        </span>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink">
          Admin, Connector Health &amp; Verification Console
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slateMuted">
          Monitor Pakistani retailer feeds, stale-data schedules, live HTTP sync logs, and offer
          verification lifecycles.
        </p>
      </div>

      <AdminDashboardClient
        initialBrands={snapshot.brands}
        initialOffers={snapshot.offers}
        initialLogs={syncLogs}
        initialSchedules={schedules}
        initialLastSync={lastGlobalSyncAt}
        persistenceStatus={persistence}
      />
    </div>
  );
}
