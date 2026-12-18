"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bell, LogOut, ShieldCheck, UserCheck } from "lucide-react";
import { BRANDS } from "@/data/brands";
import { useDealora } from "@/components/DealoraProvider";
import { formatRelativeTime } from "@/lib/format";

export default function AccountPage() {
  const {
    user,
    followedBrandSlugs,
    notifications,
    wishlistIds,
    refreshSession,
    toggleFollowBrand,
    logout,
  } = useDealora();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: mode, name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        setPassword("");
        await refreshSession();
      }
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <div className="editorial-card p-6 sm:p-8">
          <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
            DEALORA Account
          </span>
          <h1 className="mt-1 font-serif text-2xl font-bold text-ink">
            {mode === "login"
              ? "Sign in to your shopping intelligence"
              : "Create your DEALORA account"}
          </h1>
          <p className="mt-1 text-xs text-slateMuted">
            Save wishlists, follow Pakistani brands, and receive price-drop notifications.
          </p>

          <div className="mt-5 flex gap-2 rounded-xl bg-stone-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 ${
                mode === "login" ? "bg-white text-ink shadow-xs" : "text-slateMuted"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 ${
                mode === "register" ? "bg-white text-ink shadow-xs" : "text-slateMuted"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={submitAuth} className="mt-5 space-y-3 text-xs">
            {mode === "register" && (
              <div>
                <label htmlFor="auth-name" className="font-semibold text-ink">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className="font-semibold text-ink">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.pk"
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="auth-password" className="font-semibold text-ink">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={mode === "register" ? 10 : 1}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register"
                    ? "10+ chars with upper, lower & number"
                    : "Enter your password"
                }
                className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-sm"
              />
            </div>

            {error && (
              <p role="alert" className="font-medium text-terracotta-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-jade-600 py-2.5 text-xs font-bold text-white hover:bg-jade-700 transition disabled:opacity-50"
            >
              {busy ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const followedBrands = BRANDS.filter((b) => followedBrandSlugs.includes(b.slug));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="editorial-card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-jade-600 text-white">
            <UserCheck className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-ink">{user.name}</h1>
              <span className="rounded-full bg-jade-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-jade-700">
                {user.role}
              </span>
            </div>
            <p className="text-xs text-slateMuted">
              {user.email} · {wishlistIds.length} wishlist items · {followedBrands.length} followed
              brands
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white"
            >
              <ShieldCheck className="h-4 w-4" /> Admin &amp; Sync Ops
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-ink hover:bg-stone-50"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="editorial-card p-6">
          <h2 className="text-base font-bold text-ink">
            Followed Brands ({followedBrands.length})
          </h2>
          <p className="mt-1 text-xs text-slateMuted">
            Receive updates when these Pakistani retailers launch sales or drop prices.
          </p>
          <div className="mt-4 space-y-2.5">
            {followedBrands.length === 0 ? (
              <p className="text-xs text-slateMuted">
                You are not following any brands yet. Browse{" "}
                <Link href="/brands" className="font-bold text-jade-700 underline">
                  All Brands
                </Link>
                .
              </p>
            ) : (
              followedBrands.map((b) => (
                <div
                  key={b.slug}
                  className="flex items-center justify-between rounded-xl border border-stone-100 bg-ivory p-3"
                >
                  <Link
                    href={`/brands/${b.slug}`}
                    className="text-xs font-bold text-ink hover:text-jade-700"
                  >
                    {b.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleFollowBrand(b.slug)}
                    className="text-[11px] font-semibold text-terracotta-600 hover:underline"
                  >
                    Unfollow
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="editorial-card p-6">
          <h2 className="flex items-center gap-1.5 text-base font-bold text-ink">
            <Bell className="h-4 w-4 text-jade-600" /> Recent Notifications ({notifications.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {notifications.length === 0 ? (
              <p className="text-xs text-slateMuted">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.href}
                  className="block rounded-xl border border-stone-100 bg-ivory p-3 hover:border-stone-300"
                >
                  <div className="flex justify-between gap-2">
                    <p className="text-xs font-bold text-ink">{n.title}</p>
                    <span className="text-[10px] text-slateMuted">
                      {formatRelativeTime(n.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slateMuted">{n.body}</p>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
