import crypto from "crypto";
import fs from "fs";
import path from "path";
import { BRANDS } from "@/data/brands";
import { OFFERS } from "@/data/offers";
import { PRODUCTS } from "@/data/products";
import { hashPassword } from "@/lib/auth";
import {
  ensurePostgresSchema,
  isPostgresConfigured,
  pgAcquireSyncLock,
  pgAddNewsletterEmail,
  pgApplySyncResult,
  pgCreateNotification,
  pgCreatePriceAlert,
  pgCreateSession,
  pgCreateUser,
  pgDeletePriceAlert,
  pgGetActiveSession,
  pgGetAlertsAndNotifications,
  pgGetAnalyticsMap,
  pgGetBrands,
  pgGetFollowedBrands,
  pgGetLastGlobalSyncAt,
  pgGetLiveEvents,
  pgGetOffers,
  pgGetProductById,
  pgGetProducts,
  pgGetSyncLogs,
  pgGetUserByEmail,
  pgGetUserById,
  pgGetWishlist,
  pgMarkNotificationsRead,
  pgRecordProductView,
  pgReleaseSyncLock,
  pgRevokeSession,
  pgSeedCatalogIfEmpty,
  pgSetOfferVerification,
  pgToggleFollowBrand,
  pgToggleWishlist,
} from "@/lib/db/postgres";
import { buildInitialLiveEvents, buildInitialSyncLogs, runBrandSync } from "@/lib/sync/engine";
import { applyOfferLifecycle } from "@/lib/sync/lifecycle";
import { getDueBrandSlugs } from "@/lib/sync/scheduler";
import {
  BrandRecord,
  LiveUpdateEvent,
  OfferRecord,
  PriceAlert,
  ProductRecord,
  SyncRunLog,
  UserAccount,
  UserNotification,
  UserSession,
  VerificationStatus,
} from "@/types/dealora";

export interface DealoraPersistedState {
  brands: BrandRecord[];
  offers: OfferRecord[];
  products: ProductRecord[];
  liveEvents: LiveUpdateEvent[];
  syncLogs: SyncRunLog[];
  users: UserAccount[];
  sessions: UserSession[];
  wishlists: Record<string, string[]>;
  followedBrands: Record<string, string[]>;
  priceAlerts: PriceAlert[];
  notifications: UserNotification[];
  analytics: Record<string, { views: number; saves: number }>;
  newsletterEmails: string[];
  lastGlobalSyncAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const STATE_FILE = path.join(DATA_DIR, "dealora-state.json");

export function getPersistenceStatus(): {
  backend: "postgres" | "dev_file" | "unconfigured";
  ready: boolean;
  durableMultiInstance: boolean;
} {
  if (isPostgresConfigured()) {
    return { backend: "postgres", ready: true, durableMultiInstance: true };
  }
  if (process.env.NODE_ENV === "production") {
    return { backend: "unconfigured", ready: false, durableMultiInstance: false };
  }
  return { backend: "dev_file", ready: true, durableMultiInstance: false };
}

export function assertDurablePersistenceReady(): void {
  const status = getPersistenceStatus();
  if (!status.ready) {
    throw new Error(
      "Durable PostgreSQL/Supabase persistence (DATABASE_URL) is required in production."
    );
  }
}

function buildSeededUsers(): UserAccount[] {
  const users: UserAccount[] = [];

  const adminEmail = process.env.DEALORA_BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPass = process.env.DEALORA_BOOTSTRAP_ADMIN_PASSWORD;
  if (adminEmail && adminPass && adminPass.length >= 12) {
    users.push({
      id: "usr-admin-bootstrap",
      name: "DEALORA Operations",
      email: adminEmail,
      passwordHash: hashPassword(adminPass),
      role: "admin",
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    });
  }

  if (
    process.env.NODE_ENV !== "production" &&
    process.env.DEALORA_ENABLE_DEV_DEMO_ACCOUNTS === "true"
  ) {
    const devShopPass = process.env.DEALORA_DEV_SHOPPER_PASSWORD;
    const devAdminPass = process.env.DEALORA_DEV_ADMIN_PASSWORD;
    if (devShopPass) {
      users.push({
        id: "usr-shopper-dev",
        name: "Dev Shopper",
        email: "shopper@dealora.local",
        passwordHash: hashPassword(devShopPass),
        role: "shopper",
        tokenVersion: 1,
        createdAt: new Date().toISOString(),
      });
    }
    if (devAdminPass) {
      users.push({
        id: "usr-admin-dev",
        name: "Dev Admin",
        email: "admin@dealora.local",
        passwordHash: hashPassword(devAdminPass),
        role: "admin",
        tokenVersion: 1,
        createdAt: new Date().toISOString(),
      });
    }
  }

  return users;
}

function createInitialState(): DealoraPersistedState {
  const lifecycle = applyOfferLifecycle(
    OFFERS,
    PRODUCTS,
    new Date("2026-12-17T17:30:00.000Z").getTime()
  );

  return {
    brands: BRANDS,
    offers: lifecycle.offers,
    products: lifecycle.products,
    liveEvents: buildInitialLiveEvents(lifecycle.products, lifecycle.offers),
    syncLogs: buildInitialSyncLogs(BRANDS),
    users: buildSeededUsers(),
    sessions: [],
    wishlists: {},
    followedBrands: {},
    priceAlerts: [],
    notifications: [],
    analytics: {},
    newsletterEmails: [],
    lastGlobalSyncAt: "2026-12-17T17:22:00.000Z",
  };
}

const globalForStore = globalThis as unknown as {
  __dealoraState?: DealoraPersistedState;
  __dealoraPgBootstrapped?: boolean;
  __dealoraDevSyncLock?: boolean;
};

async function ensurePgBootstrapped(): Promise<void> {
  if (!isPostgresConfigured() || globalForStore.__dealoraPgBootstrapped) return;
  await ensurePostgresSchema();
  const initial = createInitialState();
  await pgSeedCatalogIfEmpty(
    initial.brands,
    initial.offers,
    initial.products,
    initial.syncLogs,
    initial.liveEvents,
    initial.lastGlobalSyncAt
  );
  for (const u of initial.users) {
    const existing = await pgGetUserByEmail(u.email);
    if (!existing) await pgCreateUser(u);
  }
  globalForStore.__dealoraPgBootstrapped = true;
}

function persistDevFile(state: DealoraPersistedState): void {
  if (isPostgresConfigured() || process.env.NODE_ENV === "production") return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${STATE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf8");
    fs.renameSync(tmpFile, STATE_FILE);
  } catch {
    // Ignore in read-only test contexts
  }
}

function getDevState(): DealoraPersistedState {
  if (globalForStore.__dealoraState) return globalForStore.__dealoraState;
  if (!isPostgresConfigured() && process.env.NODE_ENV !== "production") {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, "utf8");
        const parsed = JSON.parse(raw) as Partial<DealoraPersistedState>;
        const sanitizedUsers = (parsed.users ?? []).filter(
          (u) => u.id !== "usr-shopper-demo" && u.id !== "usr-admin-demo"
        );
        globalForStore.__dealoraState = {
          ...createInitialState(),
          ...parsed,
          users: sanitizedUsers.length ? sanitizedUsers : buildSeededUsers(),
          sessions: parsed.sessions ?? [],
        };
        return globalForStore.__dealoraState;
      }
    } catch {
      // Fall back to fresh state
    }
  }
  globalForStore.__dealoraState = createInitialState();
  persistDevFile(globalForStore.__dealoraState);
  return globalForStore.__dealoraState;
}

function mutateDevState<T>(fn: (state: DealoraPersistedState) => T): T {
  const state = getDevState();
  const result = fn(state);
  persistDevFile(state);
  return result;
}

// =========================================================================
// Catalog & Telemetry Repository (PostgreSQL in Prod; Dev Store Otherwise)
// =========================================================================

async function safeCatalogRead<T>(pgRead: () => Promise<T>, fallback: () => T): Promise<T> {
  if (!isPostgresConfigured()) {
    return fallback();
  }
  try {
    await ensurePgBootstrapped();
    return await pgRead();
  } catch (err) {
    console.error(
      "[DEALORA] Postgres catalog read failed; serving fallback snapshot:",
      err instanceof Error ? err.message : err
    );
    return fallback();
  }
}

export async function repoGetBrands(): Promise<BrandRecord[]> {
  return safeCatalogRead(pgGetBrands, () => getDevState().brands);
}

export async function repoGetOffers(): Promise<OfferRecord[]> {
  return safeCatalogRead(pgGetOffers, () => getDevState().offers);
}

export async function repoGetProducts(): Promise<ProductRecord[]> {
  return safeCatalogRead(pgGetProducts, () => getDevState().products);
}

export async function repoGetProductById(idOrSlug: string): Promise<ProductRecord | null> {
  return safeCatalogRead(
    () => pgGetProductById(idOrSlug),
    () => getDevState().products.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null
  );
}

export async function repoGetLiveEvents(limit = 24): Promise<LiveUpdateEvent[]> {
  return safeCatalogRead(
    () => pgGetLiveEvents(limit),
    () => getDevState().liveEvents.slice(0, limit)
  );
}

export async function repoGetSyncLogs(limit = 60): Promise<SyncRunLog[]> {
  return safeCatalogRead(
    () => pgGetSyncLogs(limit),
    () => getDevState().syncLogs.slice(0, limit)
  );
}

export async function repoGetAnalyticsMap(): Promise<
  Record<string, { views: number; saves: number }>
> {
  return safeCatalogRead(pgGetAnalyticsMap, () => getDevState().analytics);
}

export async function repoGetLastGlobalSyncAt(): Promise<string> {
  return safeCatalogRead(pgGetLastGlobalSyncAt, () => getDevState().lastGlobalSyncAt);
}

export async function repoGetCatalogSnapshot(): Promise<{
  brands: BrandRecord[];
  offers: OfferRecord[];
  products: ProductRecord[];
  liveEvents: LiveUpdateEvent[];
  analytics: Record<string, { views: number; saves: number }>;
  lastGlobalSyncAt: string;
}> {
  return safeCatalogRead(
    async () => {
      const [brands, offers, products, liveEvents, analytics, lastGlobalSyncAt] = await Promise.all([
        pgGetBrands(),
        pgGetOffers(),
        pgGetProducts(),
        pgGetLiveEvents(24),
        pgGetAnalyticsMap(),
        pgGetLastGlobalSyncAt(),
      ]);
      return { brands, offers, products, liveEvents, analytics, lastGlobalSyncAt };
    },
    () => {
      const s = getDevState();
      return {
        brands: s.brands,
        offers: s.offers,
        products: s.products,
        liveEvents: s.liveEvents,
        analytics: s.analytics,
        lastGlobalSyncAt: s.lastGlobalSyncAt,
      };
    }
  );
}

export async function recordProductView(productId: string): Promise<void> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgRecordProductView(productId);
    return;
  }
  if (process.env.NODE_ENV === "production") return;
  mutateDevState((state) => {
    const cur = state.analytics[productId] ?? { views: 0, saves: 0 };
    state.analytics[productId] = { ...cur, views: cur.views + 1 };
  });
}

export async function setOfferVerification(
  offerId: string,
  status: VerificationStatus
): Promise<OfferRecord | null> {
  assertDurablePersistenceReady();
  const nowIso = new Date().toISOString();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgSetOfferVerification(offerId, status, nowIso);
  }
  return mutateDevState((state) => {
    const idx = state.offers.findIndex((o) => o.id === offerId);
    if (idx < 0) return null;
    state.offers[idx] = {
      ...state.offers[idx],
      verificationStatus: status,
      lastVerifiedAt: nowIso,
      isFeaturedSale: status === "verified" ? state.offers[idx].isFeaturedSale : false,
    };
    state.products = state.products.map((p) =>
      p.offerId === offerId ? { ...p, verificationStatus: status, lastVerifiedAt: nowIso } : p
    );
    return state.offers[idx];
  });
}

export async function triggerBrandOrGlobalSync(
  brandSlug?: string,
  onlyDue = false
): Promise<{
  logs: SyncRunLog[];
  lastGlobalSyncAt: string;
  skippedDueToLock?: boolean;
}> {
  assertDurablePersistenceReady();

  const ownerId = `worker-${crypto.randomUUID()}`;
  const lockName = brandSlug ? `sync:brand:${brandSlug}` : "sync:global";

  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    const acquired = await pgAcquireSyncLock(lockName, ownerId, 180);
    if (!acquired) {
      return {
        logs: [],
        lastGlobalSyncAt: await pgGetLastGlobalSyncAt(),
        skippedDueToLock: true,
      };
    }
  } else {
    if (globalForStore.__dealoraDevSyncLock) {
      return {
        logs: [],
        lastGlobalSyncAt: getDevState().lastGlobalSyncAt,
        skippedDueToLock: true,
      };
    }
    globalForStore.__dealoraDevSyncLock = true;
  }

  try {
    const brands = await repoGetBrands();
    let products = await repoGetProducts();
    let offers = await repoGetOffers();

    let targets = brandSlug ? brands.filter((b) => b.slug === brandSlug) : brands;
    if (onlyDue && !brandSlug) {
      const dueSet = new Set(getDueBrandSlugs(brands));
      targets = targets.filter((b) => dueSet.has(b.slug));
    }

    const newLogs: SyncRunLog[] = [];
    const newEvents: LiveUpdateEvent[] = [];
    const updatedBrands = [...brands];
    const nowIso = new Date().toISOString();

    for (const brand of targets) {
      const res = await runBrandSync(brand, products, offers);
      products = res.products;
      offers = res.offers;
      newLogs.push(res.log);
      newEvents.push(...res.newEvents);

      const bIdx = updatedBrands.findIndex((b) => b.slug === brand.slug);
      if (bIdx >= 0) updatedBrands[bIdx] = res.updatedBrand;

      if (isPostgresConfigured()) {
        await pgApplySyncResult({
          updatedBrand: res.updatedBrand,
          brandProducts: res.products.filter((p) => p.brandSlug === brand.slug),
          brandOffers: res.offers.filter((o) => o.brandSlug === brand.slug),
          log: res.log,
          newEvents: res.newEvents,
          nowIso: res.log.completedAt,
        });
      }

      if (targets.length > 1) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }

    if (!isPostgresConfigured()) {
      mutateDevState((s) => {
        s.brands = updatedBrands;
        s.products = products;
        s.offers = offers;
        s.syncLogs = [...newLogs, ...s.syncLogs].slice(0, 60);
        s.liveEvents = [...newEvents, ...s.liveEvents].slice(0, 30);
        s.lastGlobalSyncAt = nowIso;

        for (const alert of s.priceAlerts) {
          if (alert.triggered) continue;
          const prod = s.products.find((p) => p.id === alert.productId);
          if (prod && prod.currentPricePkr <= alert.targetPricePkr) {
            alert.triggered = true;
            s.notifications.unshift({
              id: `notif-alert-${alert.id}-${Date.now()}`,
              userId: alert.userId,
              title: `Price Alert Hit: ${prod.brandName} ${prod.title}`,
              body: `Now Rs. ${prod.currentPricePkr.toLocaleString("en-PK")} (target: Rs. ${alert.targetPricePkr.toLocaleString("en-PK")}).`,
              href: `/products/${prod.id}`,
              createdAt: nowIso,
              read: false,
              kind: "price_drop",
            });
          }
        }
      });
    }

    return { logs: newLogs, lastGlobalSyncAt: nowIso };
  } finally {
    if (isPostgresConfigured()) {
      await pgReleaseSyncLock(lockName, ownerId).catch(() => {});
    } else {
      globalForStore.__dealoraDevSyncLock = false;
    }
  }
}

// =========================================================================
// User, Session & Personalization Repository
// =========================================================================

export async function repoFindUserByEmail(email: string): Promise<UserAccount | null> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgGetUserByEmail(email);
  }
  return getDevState().users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function repoFindUserById(userId: string): Promise<UserAccount | null> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgGetUserById(userId);
  }
  return getDevState().users.find((u) => u.id === userId) ?? null;
}

export async function repoCreateUser(user: UserAccount): Promise<void> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgCreateUser(user);
    return;
  }
  mutateDevState((s) => {
    s.users.push(user);
    s.wishlists[user.id] = [];
    s.followedBrands[user.id] = [];
  });
}

export async function repoCreateSession(
  userId: string,
  tokenVersion: number,
  ttlHours: number
): Promise<UserSession> {
  assertDurablePersistenceReady();
  const now = new Date();
  const session: UserSession = {
    id: `sess-${crypto.randomUUID()}`,
    userId,
    tokenVersion,
    expiresAt: new Date(now.getTime() + ttlHours * 60 * 60 * 1000).toISOString(),
    revokedAt: null,
    createdAt: now.toISOString(),
  };
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgCreateSession(session);
    return session;
  }
  mutateDevState((s) => {
    s.sessions.push(session);
  });
  return session;
}

export async function repoGetActiveSession(sessionId: string): Promise<UserSession | null> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgGetActiveSession(sessionId);
  }
  const s = getDevState().sessions.find((x) => x.id === sessionId);
  if (!s || s.revokedAt || new Date(s.expiresAt).getTime() <= Date.now()) {
    return null;
  }
  return s;
}

export async function repoRevokeSession(sessionId: string): Promise<void> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgRevokeSession(sessionId);
    return;
  }
  mutateDevState((s) => {
    const sess = s.sessions.find((x) => x.id === sessionId);
    if (sess) sess.revokedAt = new Date().toISOString();
  });
}

export async function repoGetWishlist(userId: string): Promise<string[]> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgGetWishlist(userId);
  }
  return getDevState().wishlists[userId] ?? [];
}

export async function repoToggleWishlist(
  userId: string,
  productId: string
): Promise<{ saved: boolean; items: string[] }> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgToggleWishlist(userId, productId);
  }
  return mutateDevState((state) => {
    const current = state.wishlists[userId] ?? [];
    const exists = current.includes(productId);
    const updated = exists ? current.filter((id) => id !== productId) : [...current, productId];
    state.wishlists[userId] = updated;
    const stats = state.analytics[productId] ?? { views: 0, saves: 0 };
    state.analytics[productId] = {
      ...stats,
      saves: Math.max(0, stats.saves + (exists ? -1 : 1)),
    };
    return { saved: !exists, items: updated };
  });
}

export async function repoGetFollowedBrands(userId: string): Promise<string[]> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgGetFollowedBrands(userId);
  }
  return getDevState().followedBrands[userId] ?? [];
}

export async function repoToggleFollowBrand(
  userId: string,
  brandSlug: string
): Promise<{ following: boolean; brands: string[] }> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgToggleFollowBrand(userId, brandSlug);
  }
  return mutateDevState((state) => {
    const current = state.followedBrands[userId] ?? [];
    const exists = current.includes(brandSlug);
    const updated = exists ? current.filter((s) => s !== brandSlug) : [...current, brandSlug];
    state.followedBrands[userId] = updated;
    return { following: !exists, brands: updated };
  });
}

export async function repoGetAlertsAndNotifications(userId: string): Promise<{
  alerts: PriceAlert[];
  notifications: UserNotification[];
}> {
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    return pgGetAlertsAndNotifications(userId);
  }
  const s = getDevState();
  return {
    alerts: s.priceAlerts.filter((a) => a.userId === userId),
    notifications: s.notifications.filter((n) => n.userId === userId),
  };
}

export async function repoCreatePriceAlert(alert: PriceAlert): Promise<void> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgCreatePriceAlert(alert);
    return;
  }
  mutateDevState((s) => {
    s.priceAlerts.unshift(alert);
  });
}

export async function repoDeletePriceAlert(userId: string, alertId: string): Promise<void> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgDeletePriceAlert(userId, alertId);
    return;
  }
  mutateDevState((s) => {
    s.priceAlerts = s.priceAlerts.filter((a) => !(a.id === alertId && a.userId === userId));
  });
}

export async function repoCreateNotification(n: UserNotification): Promise<void> {
  if (!getPersistenceStatus().ready) return;
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgCreateNotification(n);
    return;
  }
  mutateDevState((s) => {
    s.notifications.unshift(n);
  });
}

export async function repoMarkNotificationsRead(userId: string): Promise<void> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgMarkNotificationsRead(userId);
    return;
  }
  mutateDevState((s) => {
    s.notifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
  });
}

export async function repoAddNewsletterEmail(email: string): Promise<void> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    await ensurePgBootstrapped();
    await pgAddNewsletterEmail(email);
    return;
  }
  mutateDevState((s) => {
    if (!s.newsletterEmails.includes(email)) {
      s.newsletterEmails.push(email);
    }
  });
}
