# DEALORA — Manual Supabase & PostgreSQL Migration Runbook

Because the Antigravity Supabase OAuth plugin is currently unavailable (`Unrecognized client_id`), follow this verified manual workflow to provision, back up, migrate, and verify your Supabase PostgreSQL database.

## 1. Pre-Migration Backup (If Existing Database Has Data)

Take a logical backup before applying any schema change:

```bash
pg_dump "$DIRECT_URL" --format=custom --no-owner --no-privileges -f dealora_pre_migration_$(date +%Y%m%d_%H%M%S).dump
```

Or in **Supabase Dashboard → Database → Backups**, trigger an on-demand snapshot (Pro) or export schema/data before proceeding.

## 2. Configure Connection Strings

In your Supabase Project (**Project Settings → Database → Connection Strings**):
- Copy the **Transaction Pooler** URI (port `6543`, `?pgbouncer=true`) into `DATABASE_URL` (for Next.js & `pg.Pool` / Prisma runtime).
- Copy the **Direct Connection** URI (port `5432`) into `DIRECT_URL` (for Prisma schema push / SQL migrations).

```env
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=require"
DIRECT_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require"
DEALORA_SESSION_SECRET="<at-least-32-char-random-hex>"
DEALORA_SYNC_CRON_SECRET="<at-least-32-char-random-hex>"
```

## 3. Apply Migrations (Choose Option A or Option B)

### Option A — Supabase Dashboard SQL Editor (Zero Local CLI Required)
1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Paste and run the full contents of `supabase/migrations/20261217180000_dealora_production_schema.sql`.
3. Paste and run the full contents of `supabase/migrations/20261217190000_add_product_image_url_and_sync_locks.sql`.
4. Run the verification queries in `supabase/MANUAL_MIGRATION_AND_ROLLBACK.sql` and confirm all **16 tables** appear with `rowsecurity = true`.

### Option B — Prisma / CLI Migration
```bash
npx prisma validate
npx prisma db push --schema=prisma/schema.prisma
```
(Or run `psql "$DIRECT_URL" -f supabase/migrations/20261217180000_dealora_production_schema.sql` followed by `20261217190000_add_product_image_url_and_sync_locks.sql`.)

## 4. Verify Live Database Health

1. Start the application with `DATABASE_URL` set.
2. Call `GET /api/health` and confirm:
   - `"status": "ok"`
   - `"persistence.backend": "postgres"`
   - `"persistence.postgresConnected": true`
   - `"persistence.durableMultiInstance": true`

## 5. Rollback Procedure

If a migration causes regressions:
1. Restore from your pre-migration `pg_dump`:
   ```bash
   pg_restore --clean --if-exists --no-owner -d "$DIRECT_URL" dealora_pre_migration_<timestamp>.dump
   ```
2. Or, to revert a fresh schema install cleanly, run the commented rollback block at the bottom of `supabase/MANUAL_MIGRATION_AND_ROLLBACK.sql`.
