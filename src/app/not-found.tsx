import React from "react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <div className="editorial-card p-8">
        <span className="text-xs font-bold uppercase tracking-widest text-jade-700">404</span>
        <h1 className="mt-2 font-serif text-3xl font-bold text-ink">Page Not Found</h1>
        <p className="mt-2 text-sm text-slateMuted">
          The product, brand, or offer you requested could not be found or has been retired.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/explore"
            className="rounded-xl bg-jade-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-jade-700"
          >
            Explore Catalog
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-xs font-bold text-ink hover:bg-stone-50"
          >
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
