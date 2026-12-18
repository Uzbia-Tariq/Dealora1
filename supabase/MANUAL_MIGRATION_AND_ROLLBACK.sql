-- =====================================================================
-- DEALORA Manual Supabase / PostgreSQL Migration & Verification Script
-- Run this in Supabase Dashboard -> SQL Editor (wrapped safely).
-- =====================================================================

begin;

-- Execute contents of:
--   1) supabase/migrations/20261217180000_dealora_production_schema.sql
--   2) supabase/migrations/20261217190000_add_product_image_url_and_sync_locks.sql
-- Note: If pasting manually in Supabase SQL Editor, paste 20261217180000 first,
-- then 20261217190000, then run the verification block below.

-- Verification checks (safe read-only):
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'brands', 'offers', 'products', 'product_price_history',
    'live_update_events', 'sync_run_logs', 'users', 'user_sessions',
    'wishlists', 'followed_brands', 'price_alerts', 'notifications',
    'product_analytics', 'newsletter_subscribers', 'platform_meta', 'sync_locks'
  )
order by table_name;

select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

commit;

-- =====================================================================
-- EMERGENCY ROLLBACK SCRIPT (ONLY RUN TO REVERT MIGRATION)
-- =====================================================================
/*
begin;
drop table if exists public.sync_locks cascade;
drop table if exists public.platform_meta cascade;
drop table if exists public.newsletter_subscribers cascade;
drop table if exists public.product_analytics cascade;
drop table if exists public.notifications cascade;
drop table if exists public.price_alerts cascade;
drop table if exists public.followed_brands cascade;
drop table if exists public.wishlists cascade;
drop table if exists public.user_sessions cascade;
drop table if exists public.users cascade;
drop table if exists public.sync_run_logs cascade;
drop table if exists public.live_update_events cascade;
drop table if exists public.product_price_history cascade;
drop table if exists public.products cascade;
drop table if exists public.offers cascade;
drop table if exists public.brands cascade;
commit;
*/
