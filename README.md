# DEALORA — Pakistan's Complete Shopping Intelligence Platform

> **"Everything worth shopping. All in one place."**
> Discover more. Spend smarter. Pakistan's shopping universe, simplified.

## Production Environment Configuration

Required environment variables for production deployment:

```bash
NODE_ENV=production
DATABASE_URL=postgresql://user:password@host:5432/dealora?sslmode=require
DEALORA_SESSION_SECRET=<at-least-32-character-random-secret>
DEALORA_BOOTSTRAP_ADMIN_EMAIL=ops@yourdomain.pk
DEALORA_BOOTSTRAP_ADMIN_PASSWORD=<strong-unique-admin-password>
```

### Database Migration

Apply [supabase/migrations/20261217180000_dealora_production_schema.sql](supabase/migrations/20261217180000_dealora_production_schema.sql) to PostgreSQL / Supabase. When `DATABASE_URL` is configured, DEALORA automatically initializes pooled connections via `pg.Pool`. In `NODE_ENV=production`, user authentication and persistence fail closed if `DATABASE_URL` is omitted.

### Development-Only Seed Accounts

Demo accounts are disabled by default and never exist in production. In local development only (`NODE_ENV !== "production"`), you may opt in via:

```bash
DEALORA_ENABLE_DEV_DEMO_ACCOUNTS=true
DEALORA_DEV_SHOPPER_PASSWORD=<your-local-dev-password>
DEALORA_DEV_ADMIN_PASSWORD=<your-local-dev-admin-password>
```

## Commands

```bash
npm run dev       # Start development server on port 3000
npm run typecheck # Run TypeScript strict type checking
npm test          # Run automated test suite
npm run build     # Build production bundle
```
