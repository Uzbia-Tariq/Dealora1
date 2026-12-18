-- DEALORA Production PostgreSQL / Supabase Schema
-- Follows Supabase Postgres Best Practices:
--   - Explicit CHECK constraints & normalized price history
--   - Composite & partial indexes for discovery queries
--   - Row-Level Security (RLS) with (select auth.uid()) / app.current_user_id caching
--   - Strict privilege separation: anon/authenticated cannot read password hashes or sessions

create extension if not exists pgcrypto;

-- 1. Brands & Source Connector Registry
create table if not exists public.brands (
  slug text primary key,
  name text not null,
  monogram text not null,
  accent_hex text not null,
  tagline text not null,
  description text not null,
  official_website text not null,
  headquarters text not null,
  founded_year integer not null,
  categories text[] not null default '{}',
  feed_type text not null check (feed_type in ('official_json_feed', 'partner_api', 'sitemap_structured', 'scheduled_monitor')),
  refresh_interval_minutes integer not null check (refresh_interval_minutes > 0),
  last_synced_at timestamptz not null,
  last_successful_sync_at timestamptz,
  consecutive_failures integer not null default 0,
  connector_health text not null check (connector_health in ('healthy', 'degraded', 'rate_limited', 'unreachable')),
  rate_limit_policy text not null,
  supports_realtime_events boolean not null default false,
  verification_rate integer not null check (verification_rate between 0 and 100),
  data_origin text not null default 'dev_seed' check (data_origin in ('live_source', 'cached_snapshot', 'dev_seed')),
  updated_at timestamptz not null default now()
);

-- 2. Offers & Promotions (All 24 Categories)
create table if not exists public.offers (
  id text primary key,
  brand_slug text not null references public.brands(slug) on delete cascade,
  source_brand text not null,
  title text not null,
  summary text not null,
  offer_type text not null check (offer_type in (
    'percentage_discount', 'flat_discount', 'bogo_free', 'bogo_discount',
    'bundle_offer', 'multi_buy', 'bank_card_offer', 'wallet_promo',
    'free_delivery', 'clearance_sale', 'flash_sale', 'end_of_season',
    'mid_season', 'eid_sale', 'ramadan_promo', 'independence_day',
    'shopping_event', 'limited_time', 'exclusive_online', 'promo_code',
    'new_customer', 'loyalty_membership', 'gift_with_purchase', 'collection_launch'
  )),
  discount_percent integer check (discount_percent between 0 and 100),
  flat_discount_pkr integer check (flat_discount_pkr >= 0),
  promo_code text,
  bank_or_wallet_partner text,
  min_spend_pkr integer check (min_spend_pkr >= 0),
  conditions text not null,
  source_url text not null,
  discovered_at timestamptz not null,
  last_verified_at timestamptz not null,
  expires_at timestamptz,
  verification_status text not null check (verification_status in ('verified', 'unverified', 'expired', 'unable_to_verify')),
  is_exclusive boolean not null default false,
  is_featured_sale boolean not null default false,
  collection_name text,
  categories text[] not null default '{}',
  data_origin text not null default 'dev_seed' check (data_origin in ('live_source', 'cached_snapshot', 'dev_seed')),
  updated_at timestamptz not null default now()
);

create index if not exists offers_brand_status_idx on public.offers (brand_slug, verification_status);
create index if not exists offers_expires_active_idx on public.offers (expires_at) where expires_at is not null and verification_status <> 'expired';

-- 3. Products Catalog
create table if not exists public.products (
  id text primary key,
  sku text not null,
  brand_slug text not null references public.brands(slug) on delete cascade,
  brand_name text not null,
  title text not null,
  slug text not null,
  description text not null,
  category_slug text not null,
  subcategory_slug text not null,
  gender text not null check (gender in ('men', 'women', 'kids', 'unisex')),
  current_price_pkr integer not null check (current_price_pkr >= 0),
  original_price_pkr integer not null check (original_price_pkr >= 0),
  discount_percent integer not null default 0 check (discount_percent between 0 and 100),
  availability text not null check (availability in ('in_stock', 'low_stock', 'out_of_stock', 'returning_soon')),
  is_new_arrival boolean not null default false,
  season_tag text,
  collection_name text,
  offer_id text references public.offers(id) on delete set null,
  offer_type text,
  verification_status text not null check (verification_status in ('verified', 'unverified', 'expired', 'unable_to_verify')),
  data_origin text not null default 'dev_seed' check (data_origin in ('live_source', 'cached_snapshot', 'dev_seed')),
  source_url text not null,
  discovered_at timestamptz not null,
  last_updated_at timestamptz not null,
  last_verified_at timestamptz not null,
  expires_at timestamptz,
  returning_to_stock_at timestamptz,
  image_palette jsonb not null default '{}'::jsonb,
  image_label text not null,
  attributes jsonb not null default '{}'::jsonb,
  base_views integer not null default 0,
  base_saves integer not null default 0,
  comparable_group_id text,
  unique (brand_slug, sku)
);

create index if not exists products_discovery_idx on public.products (category_slug, subcategory_slug, verification_status, current_price_pkr);
create index if not exists products_brand_idx on public.products (brand_slug, last_updated_at desc);

-- 4. Normalized Historical Price Records
create table if not exists public.product_price_history (
  id bigint generated always as identity primary key,
  product_id text not null references public.products(id) on delete cascade,
  recorded_date date not null,
  price_pkr integer not null check (price_pkr >= 0),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists product_price_history_prod_idx on public.product_price_history (product_id, recorded_date desc);

-- 5. Live Update Events & Sync Audit Logs
create table if not exists public.live_update_events (
  id text primary key,
  occurred_at timestamptz not null,
  event_type text not null,
  label text not null,
  brand_slug text not null references public.brands(slug) on delete cascade,
  brand_name text not null,
  title text not null,
  detail text not null,
  target_href text not null,
  verification_status text not null,
  source_note text not null
);

create index if not exists live_update_events_time_idx on public.live_update_events (occurred_at desc);

create table if not exists public.sync_run_logs (
  id text primary key,
  brand_slug text not null references public.brands(slug) on delete cascade,
  brand_name text not null,
  started_at timestamptz not null,
  completed_at timestamptz not null,
  status text not null check (status in ('success', 'partial', 'failed', 'rate_limited')),
  products_checked integer not null default 0,
  products_updated integer not null default 0,
  price_drops_detected integer not null default 0,
  offers_verified integer not null default 0,
  offers_expired integer not null default 0,
  duplicates_skipped integer not null default 0,
  attempts integer not null default 1,
  message text not null
);

create index if not exists sync_run_logs_time_idx on public.sync_run_logs (completed_at desc);

-- 6. Users & Server-Side Revocable Sessions
create table if not exists public.users (
  id text primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null default 'shopper' check (role in ('shopper', 'admin')),
  token_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists users_email_lower_idx on public.users (lower(email));

create table if not exists public.user_sessions (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  token_version integer not null,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists user_sessions_user_idx on public.user_sessions (user_id, expires_at desc);

-- 7. User Personalization Tables (Multi-Tenant RLS)
create table if not exists public.wishlists (
  user_id text not null references public.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create index if not exists wishlists_user_idx on public.wishlists (user_id);

create table if not exists public.followed_brands (
  user_id text not null references public.users(id) on delete cascade,
  brand_slug text not null references public.brands(slug) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, brand_slug)
);

create index if not exists followed_brands_user_idx on public.followed_brands (user_id);

create table if not exists public.price_alerts (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  target_price_pkr integer not null check (target_price_pkr > 0),
  triggered boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists price_alerts_user_idx on public.price_alerts (user_id);

create table if not exists public.notifications (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  title text not null,
  body text not null,
  href text not null,
  kind text not null check (kind in ('price_drop', 'brand_update', 'expiring', 'system')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

create table if not exists public.product_analytics (
  product_id text primary key references public.products(id) on delete cascade,
  views integer not null default 0,
  saves integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  email text primary key,
  created_at timestamptz not null default now()
);

create table if not exists public.platform_meta (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- =====================================================================
-- Row Level Security (RLS) & Least-Privilege Grants
-- =====================================================================

alter table public.brands enable row level security;
alter table public.offers enable row level security;
alter table public.products enable row level security;
alter table public.product_price_history enable row level security;
alter table public.live_update_events enable row level security;
alter table public.sync_run_logs enable row level security;
alter table public.users enable row level security;
alter table public.user_sessions enable row level security;
alter table public.wishlists enable row level security;
alter table public.followed_brands enable row level security;
alter table public.price_alerts enable row level security;
alter table public.notifications enable row level security;
alter table public.product_analytics enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.platform_meta enable row level security;

alter table public.users force row level security;
alter table public.user_sessions force row level security;
alter table public.wishlists force row level security;
alter table public.followed_brands force row level security;
alter table public.price_alerts force row level security;
alter table public.notifications force row level security;

-- Public catalog read policies
create policy brands_public_read on public.brands for select using (true);
create policy offers_public_read on public.offers for select using (verification_status <> 'expired');
create policy products_public_read on public.products for select using (verification_status <> 'expired');
create policy price_history_public_read on public.product_price_history for select using (true);
create policy live_events_public_read on public.live_update_events for select using (true);

-- Multi-tenant user isolation policies (supports app.current_user_id or Supabase auth.uid())
create policy wishlists_owner_select on public.wishlists for select
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));
create policy wishlists_owner_insert on public.wishlists for insert
  with check (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));
create policy wishlists_owner_delete on public.wishlists for delete
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));

create policy followed_owner_select on public.followed_brands for select
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));
create policy followed_owner_insert on public.followed_brands for insert
  with check (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));
create policy followed_owner_delete on public.followed_brands for delete
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));

create policy alerts_owner_all on public.price_alerts for all
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text))
  with check (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));

create policy notifications_owner_select on public.notifications for select
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));
create policy notifications_owner_update on public.notifications for update
  using (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text))
  with check (user_id = coalesce(current_setting('app.current_user_id', true), auth.uid()::text));

-- Sensitive internal tables: lock down from anon/authenticated roles if exposed via Supabase Data API
revoke all on public.users from public;
revoke all on public.user_sessions from public;
revoke all on public.sync_run_logs from public;
revoke all on public.newsletter_subscribers from public;
