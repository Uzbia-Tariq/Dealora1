import React from "react";
import { AssistantPanel } from "@/components/AssistantPanel";

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-6">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-widest text-jade-700">
          AI Shopping Intelligence
        </span>
        <h1 className="mt-1 font-serif text-3xl font-bold text-ink">
          DEALORA Shopping Assistant
        </h1>
        <p className="mt-1 text-sm text-slateMuted">
          Build complete outfits under a Rupee budget, compare Pakistani brands, check price
          history, or inspect verified offer terms — grounded strictly in live indexed catalog data.
        </p>
      </div>
      <AssistantPanel />
    </div>
  );
}
