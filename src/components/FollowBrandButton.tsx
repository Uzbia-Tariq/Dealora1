"use client";

import React, { useState } from "react";
import { Bell, Check } from "lucide-react";
import { useDealora } from "@/components/DealoraProvider";

export function FollowBrandButton({
  brandSlug,
  brandName,
}: {
  brandSlug: string;
  brandName: string;
}) {
  const { followedBrandSlugs, toggleFollowBrand } = useDealora();
  const [msg, setMsg] = useState<string | null>(null);
  const isFollowing = followedBrandSlugs.includes(brandSlug);

  const onClick = async () => {
    const res = await toggleFollowBrand(brandSlug);
    if (!res.ok) {
      setMsg("Sign in on Account page to follow brands");
      setTimeout(() => setMsg(null), 2600);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
          isFollowing
            ? "border border-jade-600 bg-jade-50 text-jade-800"
            : "bg-ink text-white hover:bg-stone-800"
        }`}
      >
        {isFollowing ? <Check className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
        {isFollowing ? `Following ${brandName}` : `Follow ${brandName}`}
      </button>
      {msg && <p className="mt-1.5 text-[11px] font-medium text-terracotta-600">{msg}</p>}
    </div>
  );
}
