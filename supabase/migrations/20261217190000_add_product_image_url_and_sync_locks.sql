-- Incremental Migration: Add image_url on products + distributed sync_locks table
-- Safe to run repeatedly (idempotent).

alter table public.products
  add column if not exists image_url text;

create table if not exists public.sync_locks (
  lock_name text primary key,
  owner_id text not null,
  acquired_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.sync_locks enable row level security;
revoke all on public.sync_locks from public;
