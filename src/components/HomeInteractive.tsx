"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Mail, Search, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const HERO_EXAMPLES = [
  "Women's stitched dresses under Rs. 4,000",
  "Sneakers under Rs. 6,000",
  "Buy one get one deals",
  "Khaadi and Sapphire sales",
];

export function HeroSmartSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const handleSubmit = (qText: string) => {
    const clean = qText.trim();
    if (!clean) return;
    router.push(`/explore?q=${encodeURIComponent(clean)}`);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="mt-7 max-w-2xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(query);
        }}
        className={`flex flex-col gap-2 rounded-2xl border bg-white/95 p-2 backdrop-blur-md transition-all duration-300 sm:flex-row sm:items-center ${
          focused
            ? "border-jade-600 shadow-[0_14px_40px_-10px_rgba(11,93,71,0.22)] ring-4 ring-jade-600/10"
            : "border-[#DDD7CB] shadow-[0_10px_30px_-12px_rgba(17,18,20,0.12)]"
        }`}
      >
        <div className="flex flex-1 items-center gap-2.5 px-3">
          <Search className={`h-4 w-4 shrink-0 transition-colors ${focused ? "text-jade-600" : "text-stone-400"}`} />
          <input
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Ask naturally: "Women's stitched dresses under Rs. 4,000"`}
            className="w-full bg-transparent py-2.5 text-sm font-medium text-ink placeholder:font-normal placeholder:text-stone-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-xs font-bold tracking-wide text-white transition-all duration-200 hover:bg-jade-600"
        >
          Discover
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>
      </form>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slateMuted">
          <Sparkles className="h-3 w-3 text-[#C79A3E]" /> Try:
        </span>
        {HERO_EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => handleSubmit(ex)}
            className="rounded-full border border-[#E5E1D8] bg-white/80 px-3 py-1 text-[11px] font-medium text-ink/80 backdrop-blur-sm transition-all duration-200 hover:border-jade-600 hover:bg-jade-50 hover:text-jade-700"
          >
            {ex}
          </button>
        ))}
      </div>
    </motion.div>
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
    <form onSubmit={submit} className="mt-6 max-w-lg">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 backdrop-blur-md focus-within:border-[#D4AE5E]/70 transition">
          <Mail className="h-4 w-4 text-stone-400 shrink-0" />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.pk"
            className="w-full bg-transparent text-xs text-white placeholder:text-stone-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#D4AE5E] px-6 py-3 text-xs font-bold tracking-wide text-[#0C0D10] hover:bg-[#E2C27A] transition shrink-0"
        >
          {loading ? "Joining..." : "Get Verified Alerts"}
        </button>
      </div>
      {status && (
        <p
          className={`mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium ${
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
