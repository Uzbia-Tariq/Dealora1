"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <div className="editorial-card p-8">
        <span className="text-xs font-bold uppercase tracking-widest text-terracotta-600">
          Unexpected Error
        </span>
        <h1 className="mt-2 font-serif text-2xl font-bold text-ink">
          Something interrupted this view
        </h1>
        <p className="mt-2 text-xs text-slateMuted">
          DEALORA could not complete this request cleanly. You can retry safely below.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white hover:bg-stone-800"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-xs font-bold text-ink"
          >
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
