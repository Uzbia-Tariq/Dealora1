"use client";

import React, { useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Database, RefreshCw, ShieldCheck } from "lucide-react";
import { dataOriginMeta, formatRelativeTime } from "@/lib/format";
import type { ScheduleSnapshot } from "@/lib/sync/scheduler";
import { BrandRecord, OfferRecord, SyncRunLog, VerificationStatus } from "@/types/dealora";

export function AdminDashboardClient({
  initialBrands,
  initialOffers,
  initialLogs,
  initialSchedules,
  initialLastSync,
  persistenceStatus,
}: {
  initialBrands: BrandRecord[];
  initialOffers: OfferRecord[];
  initialLogs: SyncRunLog[];
  initialSchedules: ScheduleSnapshot[];
  initialLastSync: string;
  persistenceStatus: { backend: string; ready: boolean; durableMultiInstance: boolean };
}) {
  const [brands, setBrands] = useState(initialBrands);
  const [offers, setOffers] = useState(initialOffers);
  const [logs, setLogs] = useState(initialLogs);
  const [schedules, setSchedules] = useState(initialSchedules);
  const [lastSync, setLastSync] = useState(initialLastSync);
  const [syncingSlug, setSyncingSlug] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const triggerSync = async (brandSlug?: string, onlyDue = false) => {
    setSyncingSlug(brandSlug ?? (onlyDue ? "__due__" : "__all__"));
    setNotice(null);
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandSlug, onlyDue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Sync failed");
        return;
      }
      setLastSync(data.lastGlobalSyncAt);
      const syncStatusRes = await fetch("/api/sync", { cache: "no-store" });
      if (syncStatusRes.ok) {
        const sData = await syncStatusRes.json();
        setBrands(sData.brands);
        setLogs(sData.logs);
        setSchedules(sData.schedules ?? []);
      }
      setNotice(
        brandSlug
          ? `Synchronized ${brandSlug} against live storefront.`
          : `Live HTTP sync completed across ${data.logs.length} connector(s).`
      );
    } finally {
      setSyncingSlug(null);
    }
  };

  const updateOfferStatus = async (offerId: string, status: VerificationStatus) => {
    const res = await fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offerId, status }),
    });
    const data = await res.json();
    if (!res.ok) {
      setNotice(data.error || "Failed to update verification.");
      return;
    }
    setOffers((prev) => prev.map((o) => (o.id === offerId ? data.offer : o)));
    setNotice(`Updated offer ${offerId} to "${status}".`);
  };

  const scheduleMap = new Map(schedules.map((s) => [s.brandSlug, s]));

  return (
    <div className="space-y-8">
      {/* Persistence & Sync Status Bar */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="editorial-card p-5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-jade-700">
            <Database className="h-3.5 w-3.5" /> Persistence Backend
          </p>
          <p className="mt-1 text-sm font-bold text-ink">
            Backend: <span className="uppercase">{persistenceStatus.backend}</span> ·{" "}
            {persistenceStatus.durableMultiInstance
              ? "Durable Multi-Instance Postgres"
              : "Single-Instance Dev File (Not for Production Scale)"}
          </p>
        </div>

        <div className="editorial-card flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-jade-700">
              Live Sync Engine
            </p>
            <p className="mt-1 text-sm font-bold text-ink">
              Last global check: {formatRelativeTime(lastSync)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={syncingSlug !== null}
              onClick={() => triggerSync(undefined, true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-stone-50 disabled:opacity-40"
            >
              Sync Due Only
            </button>
            <button
              type="button"
              disabled={syncingSlug !== null}
              onClick={() => triggerSync(undefined, false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-jade-600 px-4 py-2 text-xs font-bold text-white hover:bg-jade-700 disabled:opacity-40"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncingSlug === "__all__" ? "animate-spin" : ""}`}
              />
              Sync All 14 Live
            </button>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-jade-200 bg-jade-50 px-4 py-2.5 text-xs font-semibold text-jade-800">
          {notice}
        </div>
      )}

      {/* Retailer Connector Health Table */}
      <section className="editorial-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <Activity className="h-4 w-4 text-jade-600" /> Source Connectors, Provenance &amp; Stale Detection
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-slateMuted">
                <th className="py-2 pr-4">Retailer</th>
                <th className="py-2 pr-4">Data Origin</th>
                <th className="py-2 pr-4">Cadence</th>
                <th className="py-2 pr-4">Stale Status</th>
                <th className="py-2 pr-4">Health</th>
                <th className="py-2 pr-4">Last Synced</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {brands.map((b) => {
                const origin = dataOriginMeta(b.dataOrigin);
                const sched = scheduleMap.get(b.slug);
                return (
                  <tr key={b.slug}>
                    <td className="py-2.5 pr-4 font-bold text-ink">{b.name}</td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                        {origin.label}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 tabular-nums">{b.refreshIntervalMinutes}m</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          sched?.staleStatus === "fresh"
                            ? "bg-jade-50 text-jade-700"
                            : sched?.staleStatus === "stale"
                              ? "bg-terracotta-50 text-terracotta-700"
                              : "bg-stone-100 text-stone-600"
                        }`}
                      >
                        {sched?.staleStatus ?? "unknown"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          b.connectorHealth === "healthy"
                            ? "bg-jade-50 text-jade-700"
                            : "bg-amberWarm-50 text-amberWarm-600"
                        }`}
                      >
                        {b.connectorHealth === "healthy" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {b.connectorHealth}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-slateMuted">
                      {formatRelativeTime(b.lastSyncedAt)}
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        disabled={syncingSlug !== null}
                        onClick={() => triggerSync(b.slug)}
                        className="font-bold text-jade-700 hover:underline disabled:opacity-40"
                      >
                        {syncingSlug === b.slug ? "Syncing..." : "Sync Now"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Offer Verification Lifecycle Controls */}
      <section className="editorial-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">
          <ShieldCheck className="h-4 w-4 text-jade-600" /> Offer Verification &amp; Data Origin
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-slateMuted">
                <th className="py-2 pr-4">Brand</th>
                <th className="py-2 pr-4">Offer Title</th>
                <th className="py-2 pr-4">Origin</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Set Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {offers.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 pr-4 font-bold text-ink">{o.sourceBrand}</td>
                  <td className="py-2.5 pr-4">{o.title}</td>
                  <td className="py-2.5 pr-4 text-[11px] text-slateMuted">
                    {dataOriginMeta(o.dataOrigin).label}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold">
                      {o.verificationStatus}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <select
                      aria-label={`Set verification status for ${o.title}`}
                      value={o.verificationStatus}
                      onChange={(e) =>
                        updateOfferStatus(o.id, e.target.value as VerificationStatus)
                      }
                      className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="verified">verified</option>
                      <option value="unverified">unverified</option>
                      <option value="expired">expired</option>
                      <option value="unable_to_verify">unable_to_verify</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sync Run Audit Logs */}
      <section className="editorial-card p-5">
        <h2 className="text-base font-bold text-ink">Recent Synchronization Audit Logs</h2>
        <div className="mt-3 space-y-2 max-h-80 overflow-y-auto text-xs">
          {logs.slice(0, 20).map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-100 bg-ivory p-3"
            >
              <div>
                <span className="font-bold text-ink">{log.brandName}</span>
                <span className="mx-2 text-stone-400">·</span>
                <span className="text-slateMuted">{log.message}</span>
              </div>
              <div className="text-[11px] text-slateMuted tabular-nums">
                {log.productsChecked} checked · {log.productsUpdated} updated ·{" "}
                {formatRelativeTime(log.completedAt)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
