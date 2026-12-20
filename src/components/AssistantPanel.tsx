"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Send, Sparkles, X } from "lucide-react";
import { useDealora } from "@/components/DealoraProvider";
import { formatPkr } from "@/lib/format";
import type { AssistantResponse } from "@/lib/assistant/shoppingAssistant";

const SAMPLE_PROMPTS = [
  "I need a complete winter outfit under Rs. 10,000",
  "Find women's stitched dresses under Rs. 4,000",
  "Compare Khaadi vs Sapphire current winter sales",
  "Which brands offer bank card or wallet discounts?",
];

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic text-slateMuted">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function AssistantPanel({ embedded = false }: { embedded?: boolean }) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<
    Array<{ role: "user" | "assistant"; text: string; data?: AssistantResponse }>
  >([
    {
      role: "assistant",
      text: "Ask me about current Pakistani brand sales, complete outfits under a PKR budget, brand comparisons, price drops, or verified offer conditions. Every answer is grounded in DEALORA's indexed catalog.",
    },
  ]);

  const ask = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;
    setInput("");
    setHistory((prev) => [...prev, { role: "user", text: trimmed }]);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as AssistantResponse & { error?: string };
      setHistory((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.error || data.answer,
          data: data.error ? undefined : data,
        },
      ]);
    } catch {
      setHistory((prev) => [
        ...prev,
        { role: "assistant", text: "Unable to reach shopping intelligence right now." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`flex flex-col rounded-2xl border border-[#E5E1D8] bg-white ${
        embedded ? "shadow-[0_12px_36px_-18px_rgba(17,18,20,0.14)]" : "h-full"
      }`}
    >
      <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-jade-600 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-ink">DEALORA Shopping Intelligence</h3>
            <p className="text-[11px] text-slateMuted">
              Catalog-grounded recommendations &amp; outfit budgeting
            </p>
          </div>
        </div>
        {embedded && (
          <Link
            href="/assistant"
            className="text-xs font-semibold text-jade-700 hover:underline inline-flex items-center gap-1"
          >
            Full view <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5 border-b border-stone-100 bg-stone-50/70 px-5 py-2.5">
        {SAMPLE_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            className="rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] font-medium text-ink/80 hover:border-jade-600 hover:text-jade-700 transition"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Conversation Log */}
      <div className={`flex-1 space-y-4 overflow-y-auto p-5 ${embedded ? "max-h-[420px]" : ""}`}>
        {history.map((msg, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${msg.role === "user"
                ? "bg-ink text-white"
                : "border border-stone-200/80 bg-ivory text-ink"
                }`}
            >
              {msg.role === "assistant" ? renderFormattedText(msg.text) : msg.text}
            </div>

            {msg.data && msg.data.picks.length > 0 && (
              <div className="mt-2.5 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {msg.data.picks.map((pick) => (
                  <Link
                    key={pick.id}
                    href={`/products/${pick.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3 hover:border-jade-600 transition"
                  >
                    <div className="min-w-0">
                      {pick.roleLabel && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-jade-700">
                          {pick.roleLabel}
                        </span>
                      )}
                      <p className="truncate text-xs font-semibold text-ink">{pick.title}</p>
                      <p className="text-[11px] text-slateMuted">
                        {pick.brandName} · Deal Score {pick.dealScore}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-ink tabular-nums">
                        {formatPkr(pick.currentPricePkr)}
                      </p>
                      {pick.discountPercent > 0 && (
                        <p className="text-[10px] font-semibold text-terracotta-600">
                          -{pick.discountPercent}%
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slateMuted animate-pulse">
            Analyzing indexed Pakistani catalog &amp; offer conditions...
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="flex items-center gap-2 border-t border-stone-100 p-3.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about winter outfits under Rs. 10,000, brand comparisons, or sales..."
          className="w-full rounded-xl border border-stone-200 bg-ivory px-3.5 py-2 text-xs text-ink placeholder:text-stone-400 focus:border-jade-600 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-jade-600 text-white hover:bg-jade-700 disabled:opacity-40 transition"
          aria-label="Send question"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

export function FloatingAssistantDrawer() {
  const { assistantOpen, setAssistantOpen } = useDealora();

  return (
    <AnimatePresence>
      {assistantOpen && (
        <motion.div
          key="assistant-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={() => setAssistantOpen(false)}
          className="fixed inset-0 z-50 flex justify-end bg-[#0C0D10]/45 backdrop-blur-sm"
        >
          <motion.div
            key="assistant-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-lg flex-col bg-ivory p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setAssistantOpen(false)}
              className="absolute right-6 top-6 z-10 rounded-full border border-[#E5E1D8] bg-white p-1.5 text-ink hover:bg-[#F0EDE6] transition"
              aria-label="Close AI assistant"
            >
              <X className="h-4 w-4" />
            </button>
            <AssistantPanel />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
