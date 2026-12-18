"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Mail, Search, Sparkles } from "lucide-react";

const HERO_EXAMPLES = [
  "Find women's stitched dresses under Rs. 4,000",
  "Show me sneakers under Rs. 6,000",
  "Find brands offering buy one get one deals",
  "Show the latest offers from Khaadi and Sapphire",
];

export function HeroSmartSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (qText: string) => {
    const clean = qText.trim();
    if (!clean) return;
    router.push(`/explore?q=${encodeURIComponent(clean)}`);
  };

  return (
    <div className="mt-7 max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(query);
        }}
        className="flex flex-col gap-2 rounded-2xl border border-stone-300/90 bg-white p-2 shadow-lg sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center gap-2.5 px-3">
          <Search className="h-4 w-4 text-jade-600 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Ask in plain English: "Find women's stitched dresses under Rs. 4,000"`}
            className="w-full bg-transparent py-2 text-sm text-ink placeholder:text-stone-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-jade-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-jade-700 transition shrink-0"
        >
          Discover Offers <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slateMuted">
          <Sparkles className="h-3 w-3 text-jade-600" /> Try:
        </span>
        {HERO_EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => handleSubmit(ex)}
            className="rounded-full border border-stone-200 bg-white/90 px-3 py-1 text-[11px] font-medium text-ink/80 hover:border-jade-600 hover:text-jade-700 transition"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus({ ok: true, msg: data.message });
        setEmail("");
      } else {
        setStatus({ ok: false, msg: data.error || "Subscription failed." });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 max-w-md">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-stone-700 bg-stone-900 px-3.5 py-2.5">
          <Mail className="h-4 w-4 text-stone-400 shrink-0" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.pk"
            className="w-full bg-transparent text-xs text-white placeholder:text-stone-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-jade-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-jade-500 transition shrink-0"
        >
          {loading ? "Joining..." : "Get Verified Alerts"}
        </button>
      </div>
      {status && (
        <p
          className={`mt-2 inline-flex items-center gap-1.5 text-xs font-medium ${
            status.ok ? "text-emerald-300" : "text-rose-300"
          }`}
        >
          {status.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
          {status.msg}
        </p>
      )}
    </form>
  );
}
