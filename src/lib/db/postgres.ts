import fs from "fs";
import path from "path";
import { Pool, PoolClient } from "pg";
import { PRODUCTS } from "@/data/products";
import {
  BrandRecord,
  LiveUpdateEvent,
  OfferRecord,
  PriceAlert,
  PricePoint,
  ProductRecord,
  SyncRunLog,
  UserAccount,
  UserNotification,
  UserSession,
  VerificationStatus,
} from "@/types/dealora";

const globalForPg = globalThis as unknown as {
  __dealoraPgPool?: Pool;
  __dealoraPgMigrated?: boolean;
};

function getPostgresConnectionString(): string | undefined {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    undefined
  );
}

export function isPostgresConfigured(): boolean {
  return Boolean(getPostgresConnectionString());
}

export function getPool(): Pool {
  const connStr = getPostgresConnectionString();
  if (!connStr) {
    throw new Error("DATABASE_URL is not configured.");
  }
  if (!globalForPg.__dealoraPgPool) {
    const needsSsl =
      connStr.includes("supabase") ||
      connStr.includes("prisma-data.net") ||
      connStr.includes("vercel-storage") ||
      connStr.includes("sslmode=require") ||
      process.env.PGSSLMODE === "require";
    globalForPg.__dealoraPgPool = new Pool({
      connectionString: connStr,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
  }
  return globalForPg.__dealoraPgPool;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export async function ensurePostgresSchema(): Promise<void> {
  if (!isPostgresConfigured() || globalForPg.__dealoraPgMigrated) return;
  const pool = getPool();
  const migrations = [
    "20261217180000_dealora_production_schema.sql",
    "20261217190000_add_product_image_url_and_sync_locks.sql",
  ];
  for (const file of migrations) {
    const p = path.join(process.cwd(), "supabase", "migrations", file);
    if (fs.existsSync(p)) {
      const sql = fs.readFileSync(p, "utf8");
      try {
        await pool.query(sql);
      } catch (err) {
        console.error(`[DEALORA] Migration warning (${file}):`, err instanceof Error ? err.message : err);
      }
    }
  }
  globalForPg.__dealoraPgMigrated = true;
}

export async function checkPostgresHealth(): Promise<{
  connected: boolean;
  error?: string;
}> {
  if (!isPostgresConfigured()) {
    return { connected: false, error: "DATABASE_URL is not set" };
  }
  try {
    const pool = getPool();
    await pool.query("select 1");
    return { connected: true };
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message : "Postgres connection failed",
    };
  }
}

// =========================================================================
// Distributed Sync Lock (Multi-Instance Worker Coordination)
// =========================================================================

export async function pgAcquireSyncLock(
  lockName: string,
  ownerId: string,
  ttlSeconds = 180
): Promise<boolean> {
  const pool = getPool();
  const res = await pool.query(
    `insert into public.sync_locks (lock_name, owner_id, acquired_at, expires_at)
     values ($1, $2, now(), now() + ($3 || ' seconds')::interval)
     on conflict (lock_name) do update
       set owner_id = excluded.owner_id,
           acquired_at = now(),
           expires_at = excluded.expires_at
       where public.sync_locks.expires_at < now()
          or public.sync_locks.owner_id = excluded.owner_id
     returning lock_name`,
    [lockName, ownerId, String(ttlSeconds)]
  );
  return (res.rowCount ?? 0) > 0;
}

export async function pgReleaseSyncLock(lockName: string, ownerId: string): Promise<void> {
  const pool = getPool();
  await pool.query(`delete from public.sync_locks where lock_name = $1 and owner_id = $2`, [
    lockName,
    ownerId,
  ]);
}

// =========================================================================
// Catalog & Telemetry Reads (Direct PostgreSQL Queries)
// =========================================================================

function mapBrandRow(r: Record<string, unknown>): BrandRecord {
  return {
    slug: r.slug as string,
    name: r.name as string,
    monogram: r.monogram as string,
    accentHex: r.accent_hex as string,
    tagline: r.tagline as string,
    description: r.description as string,
    officialWebsite: r.official_website as string,
    headquarters: r.headquarters as string,
    foundedYear: r.founded_year as number,
    categories: (r.categories as string[]) ?? [],
    feedType: r.feed_type as BrandRecord["feedType"],
    refreshIntervalMinutes: r.refresh_interval_minutes as number,
    lastSyncedAt: new Date(r.last_synced_at as string).toISOString(),
    lastSuccessfulSyncAt: r.last_successful_sync_at
      ? new Date(r.last_successful_sync_at as string).toISOString()
      : undefined,
    consecutiveFailures: (r.consecutive_failures as number) ?? 0,
    connectorHealth: r.connector_health as BrandRecord["connectorHealth"],
    rateLimitPolicy: r.rate_limit_policy as string,
    supportsRealtimeEvents: Boolean(r.supports_realtime_events),
    verificationRate: r.verification_rate as number,
    dataOrigin: r.data_origin as BrandRecord["dataOrigin"],
  };
}

function mapOfferRow(r: Record<string, unknown>): OfferRecord {
  return {
    id: r.id as string,
    brandSlug: r.brand_slug as string,
    sourceBrand: r.source_brand as string,
    title: r.title as string,
    summary: r.summary as string,
    offerType: r.offer_type as OfferRecord["offerType"],
    discountPercent: (r.discount_percent as number | null) ?? undefined,
    flatDiscountPkr: (r.flat_discount_pkr as number | null) ?? undefined,
    promoCode: (r.promo_code as string | null) ?? undefined,
    bankOrWalletPartner: (r.bank_or_wallet_partner as string | null) ?? undefined,
    minSpendPkr: (r.min_spend_pkr as number | null) ?? undefined,
    conditions: r.conditions as string,
    sourceUrl: r.source_url as string,
    discoveredAt: new Date(r.discovered_at as string).toISOString(),
    lastVerifiedAt: new Date(r.last_verified_at as string).toISOString(),
    expiresAt: r.expires_at ? new Date(r.expires_at as string).toISOString() : null,
    verificationStatus: r.verification_status as VerificationStatus,
    dataOrigin: r.data_origin as OfferRecord["dataOrigin"],
    isExclusive: Boolean(r.is_exclusive),
    isFeaturedSale: Boolean(r.is_featured_sale),
    collectionName: (r.collection_name as string | null) ?? undefined,
    categories: (r.categories as string[]) ?? [],
  };
}

const DEFAULT_IMAGE_BY_ID = new Map(
  PRODUCTS.filter((p) => Boolean(p.imageUrl)).map((p) => [p.id, p.imageUrl!])
);

function mapProductRow(
  r: Record<string, unknown>,
  historyByProduct: Map<string, PricePoint[]>
): ProductRecord {
  const id = r.id as string;
  return {
    id,
    sku: r.sku as string,
    brandSlug: r.brand_slug as string,
    brandName: r.brand_name as string,
    title: r.title as string,
    slug: r.slug as string,
    description: r.description as string,
    categorySlug: r.category_slug as string,
    subcategorySlug: r.subcategory_slug as string,
    gender: r.gender as ProductRecord["gender"],
    currentPricePkr: r.current_price_pkr as number,
    originalPricePkr: r.original_price_pkr as number,
    discountPercent: r.discount_percent as number,
    priceHistory: historyByProduct.get(id) ?? [],
    availability: r.availability as ProductRecord["availability"],
    isNewArrival: Boolean(r.is_new_arrival),
    seasonTag: (r.season_tag as string | null) ?? undefined,
    collectionName: (r.collection_name as string | null) ?? undefined,
    offerId: (r.offer_id as string | null) ?? undefined,
    offerType: (r.offer_type as ProductRecord["offerType"]) ?? undefined,
    verificationStatus: r.verification_status as VerificationStatus,
    dataOrigin: r.data_origin as ProductRecord["dataOrigin"],
    sourceUrl: r.source_url as string,
    imageUrl: ((r.image_url as string | null)?.trim() || DEFAULT_IMAGE_BY_ID.get(id)) ?? undefined,
    discoveredAt: new Date(r.discovered_at as string).toISOString(),
    lastUpdatedAt: new Date(r.last_updated_at as string).toISOString(),
    lastVerifiedAt: new Date(r.last_verified_at as string).toISOString(),
    expiresAt: r.expires_at ? new Date(r.expires_at as string).toISOString() : null,
    returningToStockAt: r.returning_to_stock_at
      ? new Date(r.returning_to_stock_at as string).toISOString()
      : null,
    imagePalette: (r.image_palette as ProductRecord["imagePalette"]) ?? {
      bg: "#F4F2EE",
      accent: "#0D6E52",
      pattern: "weave",
    },
    imageLabel: r.image_label as string,
    attributes: (r.attributes as ProductRecord["attributes"]) ?? {},
    baseViews: r.base_views as number,
    baseSaves: r.base_saves as number,
    comparableGroupId: (r.comparable_group_id as string | null) ?? undefined,
  };
}

export async function pgGetBrands(): Promise<BrandRecord[]> {
  const pool = getPool();
  const res = await pool.query(`select * from public.brands order by name asc`);
  return res.rows.map(mapBrandRow);
}

export async function pgGetOffers(): Promise<OfferRecord[]> {
  const pool = getPool();
  const res = await pool.query(`select * from public.offers order by last_verified_at desc`);
  return res.rows.map(mapOfferRow);
}

export async function pgGetProducts(): Promise<ProductRecord[]> {
  const pool = getPool();
  const [prodRes, histRes] = await Promise.all([
    pool.query(`select * from public.products order by last_updated_at desc`),
    pool.query(
      `select product_id, recorded_date, price_pkr, note
       from public.product_price_history order by recorded_date asc, id asc`
    ),
  ]);

  const historyMap = new Map<string, PricePoint[]>();
  for (const hr of histRes.rows) {
    const pid = hr.product_id as string;
    const list = historyMap.get(pid) ?? [];
    list.push({
      date: new Date(hr.recorded_date as string).toISOString().slice(0, 10),
      pricePkr: hr.price_pkr as number,
      note: (hr.note as string | null) ?? undefined,
    });
    historyMap.set(pid, list);
  }
  return prodRes.rows.map((r) => mapProductRow(r, historyMap));
}

export async function pgGetProductById(idOrSlug: string): Promise<ProductRecord | null> {
  const pool = getPool();
  const res = await pool.query(
    `select * from public.products where id = $1 or slug = $1 limit 1`,
    [idOrSlug]
  );
  if (!res.rows[0]) return null;
  const pid = res.rows[0].id as string;
  const histRes = await pool.query(
    `select recorded_date, price_pkr, note
     from public.product_price_history
     where product_id = $1
     order by recorded_date asc, id asc`,
    [pid]
  );
  const historyMap = new Map<string, PricePoint[]>();
  historyMap.set(
    pid,
    histRes.rows.map((hr) => ({
      date: new Date(hr.recorded_date as string).toISOString().slice(0, 10),
      pricePkr: hr.price_pkr as number,
      note: (hr.note as string | null) ?? undefined,
    }))
  );
  return mapProductRow(res.rows[0], historyMap);
}

export async function pgGetSyncLogs(limit = 60): Promise<SyncRunLog[]> {
  const pool = getPool();
  const res = await pool.query(
    `select * from public.sync_run_logs order by completed_at desc limit $1`,
    [limit]
  );
  return res.rows.map((r) => ({
    id: r.id as string,
    brandSlug: r.brand_slug as string,
    brandName: r.brand_name as string,
    startedAt: new Date(r.started_at as string).toISOString(),
    completedAt: new Date(r.completed_at as string).toISOString(),
    status: r.status as SyncRunLog["status"],
    productsChecked: r.products_checked as number,
    productsUpdated: r.products_updated as number,
    priceDropsDetected: r.price_drops_detected as number,
    offersVerified: r.offers_verified as number,
    offersExpired: r.offers_expired as number,
    duplicatesSkipped: r.duplicates_skipped as number,
    attempts: r.attempts as number,
    message: r.message as string,
  }));
}

export async function pgGetLiveEvents(limit = 24): Promise<LiveUpdateEvent[]> {
  const pool = getPool();
  const res = await pool.query(
    `select * from public.live_update_events order by occurred_at desc limit $1`,
    [limit]
  );
  return res.rows.map((r) => ({
    id: r.id as string,
    timestamp: new Date(r.occurred_at as string).toISOString(),
    eventType: r.event_type as LiveUpdateEvent["eventType"],
    label: r.label as LiveUpdateEvent["label"],
    brandSlug: r.brand_slug as string,
    brandName: r.brand_name as string,
    title: r.title as string,
    detail: r.detail as string,
    targetHref: r.target_href as string,
    verificationStatus: r.verification_status as VerificationStatus,
    sourceNote: r.source_note as string,
  }));
}

export async function pgGetAnalyticsMap(): Promise<Record<string, { views: number; saves: number }>> {
  const pool = getPool();
  const res = await pool.query(`select product_id, views, saves from public.product_analytics`);
  const map: Record<string, { views: number; saves: number }> = {};
  for (const r of res.rows) {
    map[r.product_id as string] = { views: r.views as number, saves: r.saves as number };
  }
  return map;
}

export async function pgGetLastGlobalSyncAt(): Promise<string> {
  const pool = getPool();
  const res = await pool.query(
    `select value from public.platform_meta where key = 'last_global_sync_at' limit 1`
  );
  return (res.rows[0]?.value as string) ?? new Date(0).toISOString();
}

// =========================================================================
// Transactional Catalog & Sync Mutations (Consistent Across Instances)
// =========================================================================

export async function pgRecordProductView(productId: string): Promise<void> {
  const pool = getPool();
  await pool.query(
    `insert into public.product_analytics (product_id, views, saves, updated_at)
     values ($1, 1, 0, now())
     on conflict (product_id) do update
       set views = public.product_analytics.views + 1,
           updated_at = now()`,
    [productId]
  );
}

export async function pgSetOfferVerification(
  offerId: string,
  status: VerificationStatus,
  nowIso: string
): Promise<OfferRecord | null> {
  return withTransaction(async (client) => {
    const res = await client.query(
      `update public.offers
         set verification_status = $2,
             last_verified_at = $3,
             is_featured_sale = case when $2 = 'verified' then is_featured_sale else false end,
             updated_at = now()
       where id = $1
       returning *`,
      [offerId, status, nowIso]
    );
    if (!res.rows[0]) return null;
    await client.query(
      `update public.products
         set verification_status = $2,
             last_verified_at = $3
       where offer_id = $1`,
      [offerId, status, nowIso]
    );
    return mapOfferRow(res.rows[0]);
  });
}

export async function pgApplySyncResult(params: {
  updatedBrand: BrandRecord;
  brandProducts: ProductRecord[];
  brandOffers: OfferRecord[];
  log: SyncRunLog;
  newEvents: LiveUpdateEvent[];
  nowIso: string;
}): Promise<number> {
  const { updatedBrand, brandProducts, brandOffers, log, newEvents, nowIso } = params;
  return withTransaction(async (client) => {
    await client.query(
      `update public.brands
         set last_synced_at = $2,
             last_successful_sync_at = $3,
             consecutive_failures = $4,
             connector_health = $5,
             data_origin = $6,
             updated_at = now()
       where slug = $1`,
      [
        updatedBrand.slug,
        updatedBrand.lastSyncedAt,
        updatedBrand.lastSuccessfulSyncAt ?? null,
        updatedBrand.consecutiveFailures ?? 0,
        updatedBrand.connectorHealth,
        updatedBrand.dataOrigin,
      ]
    );

    for (const o of brandOffers) {
      await client.query(
        `insert into public.offers (
          id, brand_slug, source_brand, title, summary, offer_type, discount_percent,
          flat_discount_pkr, promo_code, bank_or_wallet_partner, min_spend_pkr, conditions,
          source_url, discovered_at, last_verified_at, expires_at, verification_status,
          is_exclusive, is_featured_sale, collection_name, categories, data_origin, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,now())
        on conflict (id) do update set
          title = excluded.title,
          summary = excluded.summary,
          discount_percent = excluded.discount_percent,
          conditions = excluded.conditions,
          source_url = excluded.source_url,
          last_verified_at = excluded.last_verified_at,
          expires_at = excluded.expires_at,
          verification_status = excluded.verification_status,
          is_featured_sale = excluded.is_featured_sale,
          data_origin = excluded.data_origin,
          updated_at = now()`,
        [
          o.id, o.brandSlug, o.sourceBrand, o.title, o.summary, o.offerType, o.discountPercent ?? null,
          o.flatDiscountPkr ?? null, o.promoCode ?? null, o.bankOrWalletPartner ?? null,
          o.minSpendPkr ?? null, o.conditions, o.sourceUrl, o.discoveredAt, o.lastVerifiedAt,
          o.expiresAt, o.verificationStatus, o.isExclusive, o.isFeaturedSale, o.collectionName ?? null,
          o.categories, o.dataOrigin,
        ]
      );
    }

    for (const p of brandProducts) {
      // Prevent duplicates by unique (brand_slug, sku)
      const existing = await client.query(
        `select id, current_price_pkr from public.products where brand_slug = $1 and sku = $2 limit 1`,
        [p.brandSlug, p.sku]
      );
      if (existing.rows[0]) {
        const existingId = existing.rows[0].id as string;
        const prevPrice = existing.rows[0].current_price_pkr as number;
        await client.query(
          `update public.products
             set title = $2,
                 description = $3,
                 current_price_pkr = $4,
                 original_price_pkr = greatest(original_price_pkr, $5),
                 discount_percent = $6,
                 availability = $7,
                 is_new_arrival = $8,
                 verification_status = $9,
                 data_origin = $10,
                 source_url = $11,
                 image_url = coalesce($12, image_url),
                 last_updated_at = $13,
                 last_verified_at = $14
           where id = $1`,
          [
            existingId, p.title, p.description, p.currentPricePkr, p.originalPricePkr,
            p.discountPercent, p.availability, p.isNewArrival, p.verificationStatus,
            p.dataOrigin, p.sourceUrl, p.imageUrl ?? null, p.lastUpdatedAt, p.lastVerifiedAt,
          ]
        );
        if (prevPrice !== p.currentPricePkr) {
          await client.query(
            `insert into public.product_price_history (product_id, recorded_date, price_pkr, note)
             values ($1, $2, $3, $4)`,
            [existingId, nowIso.slice(0, 10), p.currentPricePkr, "Live storefront sync"]
          );
        }
      } else {
        await client.query(
          `insert into public.products (
            id, sku, brand_slug, brand_name, title, slug, description, category_slug,
            subcategory_slug, gender, current_price_pkr, original_price_pkr, discount_percent,
            availability, is_new_arrival, season_tag, collection_name, offer_id, offer_type,
            verification_status, data_origin, source_url, image_url, discovered_at,
            last_updated_at, last_verified_at, expires_at, returning_to_stock_at,
            image_palette, image_label, attributes, base_views, base_saves, comparable_group_id
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34)
          on conflict (id) do nothing`,
          [
            p.id, p.sku, p.brandSlug, p.brandName, p.title, p.slug, p.description, p.categorySlug,
            p.subcategorySlug, p.gender, p.currentPricePkr, p.originalPricePkr, p.discountPercent,
            p.availability, p.isNewArrival, p.seasonTag ?? null, p.collectionName ?? null,
            p.offerId ?? null, p.offerType ?? null, p.verificationStatus, p.dataOrigin,
            p.sourceUrl, p.imageUrl ?? null, p.discoveredAt, p.lastUpdatedAt, p.lastVerifiedAt,
            p.expiresAt, p.returningToStockAt ?? null, JSON.stringify(p.imagePalette),
            p.imageLabel, JSON.stringify(p.attributes), p.baseViews, p.baseSaves,
            p.comparableGroupId ?? null,
          ]
        );
        for (const pt of p.priceHistory) {
          await client.query(
            `insert into public.product_price_history (product_id, recorded_date, price_pkr, note)
             values ($1, $2, $3, $4)`,
            [p.id, pt.date, pt.pricePkr, pt.note ?? null]
          );
        }
      }
    }

    await client.query(
      `insert into public.sync_run_logs (
        id, brand_slug, brand_name, started_at, completed_at, status,
        products_checked, products_updated, price_drops_detected, offers_verified,
        offers_expired, duplicates_skipped, attempts, message
      ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        log.id, log.brandSlug, log.brandName, log.startedAt, log.completedAt, log.status,
        log.productsChecked, log.productsUpdated, log.priceDropsDetected, log.offersVerified,
        log.offersExpired, log.duplicatesSkipped, log.attempts, log.message,
      ]
    );

    for (const evt of newEvents) {
      await client.query(
        `insert into public.live_update_events (
          id, occurred_at, event_type, label, brand_slug, brand_name,
          title, detail, target_href, verification_status, source_note
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        on conflict (id) do nothing`,
        [
          evt.id, evt.timestamp, evt.eventType, evt.label, evt.brandSlug, evt.brandName,
          evt.title, evt.detail, evt.targetHref, evt.verificationStatus, evt.sourceNote,
        ]
      );
    }

    await client.query(
      `insert into public.platform_meta (key, value, updated_at)
       values ('last_global_sync_at', $1, now())
       on conflict (key) do update set value = excluded.value, updated_at = now()`,
      [nowIso]
    );

    // Evaluate active price alerts inside the same transaction
    const alertsRes = await client.query(
      `select a.id, a.user_id, a.product_id, a.target_price_pkr, p.brand_name, p.title, p.current_price_pkr
       from public.price_alerts a
       join public.products p on p.id = a.product_id
       where a.triggered = false and p.current_price_pkr <= a.target_price_pkr`
    );

    for (const ar of alertsRes.rows) {
      await client.query(`update public.price_alerts set triggered = true where id = $1`, [ar.id]);
      await client.query(
        `insert into public.notifications (id, user_id, title, body, href, kind, read, created_at)
         values ($1, $2, $3, $4, $5, 'price_drop', false, $6)`,
        [
          `notif-alert-${ar.id}-${Date.now()}`,
          ar.user_id,
          `Price Alert Hit: ${ar.brand_name} ${ar.title}`,
          `Now Rs. ${Number(ar.current_price_pkr).toLocaleString("en-PK")} (target: Rs. ${Number(ar.target_price_pkr).toLocaleString("en-PK")}).`,
          `/products/${ar.product_id}`,
          nowIso,
        ]
      );
    }

    return alertsRes.rowCount ?? 0;
  });
}

// =========================================================================
// User, Session & Personalization Queries
// =========================================================================

export async function pgGetUserByEmail(email: string): Promise<UserAccount | null> {
  const pool = getPool();
  const res = await pool.query(
    `select id, name, email, password_hash, role, token_version, created_at
     from public.users where lower(email) = lower($1) limit 1`,
    [email]
  );
  if (!res.rows[0]) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    tokenVersion: r.token_version,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function pgGetUserById(userId: string): Promise<UserAccount | null> {
  const pool = getPool();
  const res = await pool.query(
    `select id, name, email, password_hash, role, token_version, created_at
     from public.users where id = $1 limit 1`,
    [userId]
  );
  if (!res.rows[0]) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    tokenVersion: r.token_version,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function pgCreateUser(user: UserAccount): Promise<void> {
  const pool = getPool();
  await pool.query(
    `insert into public.users (id, name, email, password_hash, role, token_version, created_at)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [user.id, user.name, user.email, user.passwordHash, user.role, user.tokenVersion, user.createdAt]
  );
}

export async function pgCreateSession(session: UserSession): Promise<void> {
  const pool = getPool();
  await pool.query(
    `insert into public.user_sessions (id, user_id, token_version, expires_at, revoked_at, created_at)
     values ($1, $2, $3, $4, $5, $6)`,
    [
      session.id,
      session.userId,
      session.tokenVersion,
      session.expiresAt,
      session.revokedAt,
      session.createdAt,
    ]
  );
}

export async function pgGetActiveSession(sessionId: string): Promise<UserSession | null> {
  const pool = getPool();
  const res = await pool.query(
    `select id, user_id, token_version, expires_at, revoked_at, created_at
     from public.user_sessions
     where id = $1 and revoked_at is null and expires_at > now()
     limit 1`,
    [sessionId]
  );
  if (!res.rows[0]) return null;
  const r = res.rows[0];
  return {
    id: r.id,
    userId: r.user_id,
    tokenVersion: r.token_version,
    expiresAt: new Date(r.expires_at).toISOString(),
    revokedAt: r.revoked_at ? new Date(r.revoked_at).toISOString() : null,
    createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function pgRevokeSession(sessionId: string): Promise<void> {
  const pool = getPool();
  await pool.query(`update public.user_sessions set revoked_at = now() where id = $1`, [sessionId]);
}

export async function pgGetWishlist(userId: string): Promise<string[]> {
  const pool = getPool();
  const res = await pool.query(
    `select product_id from public.wishlists where user_id = $1 order by created_at desc`,
    [userId]
  );
  return res.rows.map((r) => r.product_id as string);
}

export async function pgToggleWishlist(
  userId: string,
  productId: string
): Promise<{ saved: boolean; items: string[] }> {
  return withTransaction(async (client) => {
    const exists = await client.query(
      `select 1 from public.wishlists where user_id = $1 and product_id = $2`,
      [userId, productId]
    );
    let saved = false;
    if (exists.rowCount && exists.rowCount > 0) {
      await client.query(`delete from public.wishlists where user_id = $1 and product_id = $2`, [
        userId,
        productId,
      ]);
      await client.query(
        `update public.product_analytics set saves = greatest(0, saves - 1), updated_at = now() where product_id = $1`,
        [productId]
      );
    } else {
      await client.query(
        `insert into public.wishlists (user_id, product_id) values ($1, $2) on conflict do nothing`,
        [userId, productId]
      );
      await client.query(
        `insert into public.product_analytics (product_id, views, saves, updated_at)
         values ($1, 0, 1, now())
         on conflict (product_id) do update set saves = public.product_analytics.saves + 1, updated_at = now()`,
        [productId]
      );
      saved = true;
    }
    const itemsRes = await client.query(
      `select product_id from public.wishlists where user_id = $1 order by created_at desc`,
      [userId]
    );
    return { saved, items: itemsRes.rows.map((r) => r.product_id as string) };
  });
}

export async function pgGetFollowedBrands(userId: string): Promise<string[]> {
  const pool = getPool();
  const res = await pool.query(
    `select brand_slug from public.followed_brands where user_id = $1 order by created_at desc`,
    [userId]
  );
  return res.rows.map((r) => r.brand_slug as string);
}

export async function pgToggleFollowBrand(
  userId: string,
  brandSlug: string
): Promise<{ following: boolean; brands: string[] }> {
  const pool = getPool();
  const exists = await pool.query(
    `select 1 from public.followed_brands where user_id = $1 and brand_slug = $2`,
    [userId, brandSlug]
  );
  let following = false;
  if (exists.rowCount && exists.rowCount > 0) {
    await pool.query(
      `delete from public.followed_brands where user_id = $1 and brand_slug = $2`,
      [userId, brandSlug]
    );
  } else {
    await pool.query(
      `insert into public.followed_brands (user_id, brand_slug) values ($1, $2) on conflict do nothing`,
      [userId, brandSlug]
    );
    following = true;
  }
  const brands = await pgGetFollowedBrands(userId);
  return { following, brands };
}

export async function pgGetAlertsAndNotifications(userId: string): Promise<{
  alerts: PriceAlert[];
  notifications: UserNotification[];
}> {
  const pool = getPool();
  const [aRes, nRes] = await Promise.all([
    pool.query(
      `select id, user_id, product_id, target_price_pkr, triggered, created_at
       from public.price_alerts where user_id = $1 order by created_at desc`,
      [userId]
    ),
    pool.query(
      `select id, user_id, title, body, href, kind, read, created_at
       from public.notifications where user_id = $1 order by created_at desc limit 30`,
      [userId]
    ),
  ]);
  return {
    alerts: aRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      productId: r.product_id,
      targetPricePkr: r.target_price_pkr,
      triggered: r.triggered,
      createdAt: new Date(r.created_at).toISOString(),
    })),
    notifications: nRes.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      title: r.title,
      body: r.body,
      href: r.href,
      kind: r.kind,
      read: r.read,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}

export async function pgCreatePriceAlert(alert: PriceAlert): Promise<void> {
  const pool = getPool();
  await pool.query(
    `insert into public.price_alerts (id, user_id, product_id, target_price_pkr, triggered, created_at)
     values ($1, $2, $3, $4, $5, $6)`,
    [alert.id, alert.userId, alert.productId, alert.targetPricePkr, alert.triggered, alert.createdAt]
  );
}

export async function pgDeletePriceAlert(userId: string, alertId: string): Promise<void> {
  const pool = getPool();
  await pool.query(`delete from public.price_alerts where id = $1 and user_id = $2`, [
    alertId,
    userId,
  ]);
}

export async function pgCreateNotification(n: UserNotification): Promise<void> {
  const pool = getPool();
  await pool.query(
    `insert into public.notifications (id, user_id, title, body, href, kind, read, created_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [n.id, n.userId, n.title, n.body, n.href, n.kind, n.read, n.createdAt]
  );
}

export async function pgMarkNotificationsRead(userId: string): Promise<void> {
  const pool = getPool();
  await pool.query(`update public.notifications set read = true where user_id = $1`, [userId]);
}

export async function pgAddNewsletterEmail(email: string): Promise<void> {
  const pool = getPool();
  await pool.query(
    `insert into public.newsletter_subscribers (email) values ($1) on conflict do nothing`,
    [email]
  );
}

export async function pgSeedCatalogIfEmpty(
  brands: BrandRecord[],
  offers: OfferRecord[],
  products: ProductRecord[],
  logs: SyncRunLog[],
  events: LiveUpdateEvent[],
  lastGlobalSyncAt: string
): Promise<void> {
  const pool = getPool();
  const countRes = await pool.query(`select count(*)::int as cnt from public.brands`);
  if ((countRes.rows[0]?.cnt ?? 0) > 0) return;

  await withTransaction(async (client) => {
    for (const b of brands) {
      await client.query(
        `insert into public.brands (
          slug, name, monogram, accent_hex, tagline, description, official_website,
          headquarters, founded_year, categories, feed_type, refresh_interval_minutes,
          last_synced_at, last_successful_sync_at, consecutive_failures, connector_health,
          rate_limit_policy, supports_realtime_events, verification_rate, data_origin
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
        on conflict (slug) do nothing`,
        [
          b.slug, b.name, b.monogram, b.accentHex, b.tagline, b.description, b.officialWebsite,
          b.headquarters, b.foundedYear, b.categories, b.feedType, b.refreshIntervalMinutes,
          b.lastSyncedAt, b.lastSuccessfulSyncAt ?? b.lastSyncedAt, b.consecutiveFailures ?? 0,
          b.connectorHealth, b.rateLimitPolicy, b.supportsRealtimeEvents, b.verificationRate,
          b.dataOrigin,
        ]
      );
    }

    for (const o of offers) {
      await client.query(
        `insert into public.offers (
          id, brand_slug, source_brand, title, summary, offer_type, discount_percent,
          flat_discount_pkr, promo_code, bank_or_wallet_partner, min_spend_pkr, conditions,
          source_url, discovered_at, last_verified_at, expires_at, verification_status,
          is_exclusive, is_featured_sale, collection_name, categories, data_origin
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
        on conflict (id) do nothing`,
        [
          o.id, o.brandSlug, o.sourceBrand, o.title, o.summary, o.offerType, o.discountPercent ?? null,
          o.flatDiscountPkr ?? null, o.promoCode ?? null, o.bankOrWalletPartner ?? null,
          o.minSpendPkr ?? null, o.conditions, o.sourceUrl, o.discoveredAt, o.lastVerifiedAt,
          o.expiresAt, o.verificationStatus, o.isExclusive, o.isFeaturedSale, o.collectionName ?? null,
          o.categories, o.dataOrigin,
        ]
      );
    }

    for (const p of products) {
      await client.query(
        `insert into public.products (
          id, sku, brand_slug, brand_name, title, slug, description, category_slug,
          subcategory_slug, gender, current_price_pkr, original_price_pkr, discount_percent,
          availability, is_new_arrival, season_tag, collection_name, offer_id, offer_type,
          verification_status, data_origin, source_url, image_url, discovered_at, last_updated_at,
          last_verified_at, expires_at, returning_to_stock_at, image_palette, image_label,
          attributes, base_views, base_saves, comparable_group_id
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34)
        on conflict (id) do nothing`,
        [
          p.id, p.sku, p.brandSlug, p.brandName, p.title, p.slug, p.description, p.categorySlug,
          p.subcategorySlug, p.gender, p.currentPricePkr, p.originalPricePkr, p.discountPercent,
          p.availability, p.isNewArrival, p.seasonTag ?? null, p.collectionName ?? null,
          p.offerId ?? null, p.offerType ?? null, p.verificationStatus, p.dataOrigin, p.sourceUrl,
          p.imageUrl ?? null, p.discoveredAt, p.lastUpdatedAt, p.lastVerifiedAt, p.expiresAt,
          p.returningToStockAt ?? null, JSON.stringify(p.imagePalette), p.imageLabel,
          JSON.stringify(p.attributes), p.baseViews, p.baseSaves, p.comparableGroupId ?? null,
        ]
      );
      for (const pt of p.priceHistory) {
        await client.query(
          `insert into public.product_price_history (product_id, recorded_date, price_pkr, note)
           values ($1, $2, $3, $4)`,
          [p.id, pt.date, pt.pricePkr, pt.note ?? null]
        );
      }
    }

    for (const log of logs) {
      await client.query(
        `insert into public.sync_run_logs (
          id, brand_slug, brand_name, started_at, completed_at, status,
          products_checked, products_updated, price_drops_detected, offers_verified,
          offers_expired, duplicates_skipped, attempts, message
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
        on conflict (id) do nothing`,
        [
          log.id, log.brandSlug, log.brandName, log.startedAt, log.completedAt, log.status,
          log.productsChecked, log.productsUpdated, log.priceDropsDetected, log.offersVerified,
          log.offersExpired, log.duplicatesSkipped, log.attempts, log.message,
        ]
      );
    }

    for (const evt of events) {
      await client.query(
        `insert into public.live_update_events (
          id, occurred_at, event_type, label, brand_slug, brand_name,
          title, detail, target_href, verification_status, source_note
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
        on conflict (id) do nothing`,
        [
          evt.id, evt.timestamp, evt.eventType, evt.label, evt.brandSlug, evt.brandName,
          evt.title, evt.detail, evt.targetHref, evt.verificationStatus, evt.sourceNote,
        ]
      );
    }

    await client.query(
      `insert into public.platform_meta (key, value, updated_at)
       values ('last_global_sync_at', $1, now())
       on conflict (key) do nothing`,
      [lastGlobalSyncAt]
    );
  });
}
