"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { UserNotification } from "@/types/dealora";

export interface ClientUser {
  id: string;
  name: string;
  email: string;
  role: "shopper" | "admin";
}

interface DealoraContextValue {
  user: ClientUser | null;
  wishlistIds: string[];
  followedBrandSlugs: string[];
  notifications: UserNotification[];
  loadingSession: boolean;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  refreshSession: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleFollowBrand: (brandSlug: string) => Promise<{ ok: boolean; error?: string }>;
  markNotificationsRead: () => Promise<void>;
  logout: () => Promise<void>;
}

const DealoraContext = createContext<DealoraContextValue | undefined>(undefined);

export function DealoraProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [followedBrandSlugs, setFollowedBrandSlugs] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loadingSession, setLoadingSession] = useState(true);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user ?? null);
      setWishlistIds(data.wishlistIds ?? []);
      setFollowedBrandSlugs(data.followedBrandSlugs ?? []);
      setNotifications(data.notifications ?? []);
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const toggleWishlist = useCallback(async (productId: string) => {
    const res = await fetch("/api/user/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || "Sign in required" };
    }
    setWishlistIds(data.items ?? []);
    return { ok: true };
  }, []);

  const toggleFollowBrand = useCallback(async (brandSlug: string) => {
    const res = await fetch("/api/user/follow", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brandSlug }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || "Sign in required" };
    }
    setFollowedBrandSlugs(data.brands ?? []);
    return { ok: true };
  }, []);

  const markNotificationsRead = useCallback(async () => {
    await fetch("/api/user/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_notifications_read" }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setUser(null);
    setWishlistIds([]);
    setFollowedBrandSlugs([]);
    setNotifications([]);
  }, []);

  return (
    <DealoraContext.Provider
      value={{
        user,
        wishlistIds,
        followedBrandSlugs,
        notifications,
        loadingSession,
        assistantOpen,
        setAssistantOpen,
        refreshSession,
        toggleWishlist,
        toggleFollowBrand,
        markNotificationsRead,
        logout,
      }}
    >
      {children}
    </DealoraContext.Provider>
  );
}

export function useDealora() {
  const ctx = useContext(DealoraContext);
  if (!ctx) throw new Error("useDealora must be used inside DealoraProvider");
  return ctx;
}
