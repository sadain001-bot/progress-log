# Deployment

## Option A — single server / VM (works today with the file store)

```bash
npm ci && npm run build
SESSION_SECRET="$(openssl rand -base64 48)" \
NEXT_PUBLIC_SITE_URL=https://your-domain.ae \
ENABLE_DEMO_ACCOUNTS=false \
DATA_DIR=/var/lib/manzil \
npm start   # port 3000; put Nginx/Caddy in front for TLS
```

Back up `DATA_DIR` nightly (`store.json` + `uploads/`).

## Option B — Vercel (preview) → Vercel + Supabase (production)

- **Preview / demo:** import the repo in Vercel, root directory `dubai-estate`, set `SESSION_SECRET` and `DATA_DRIVER=memory`. The app runs fully; changes made in the admin reset when the server restarts.
- **Production:**
  1. Create a Supabase project (or Postgres 15+ with PostGIS). Enable `postgis`, `pg_trgm`, `citext`. Run `psql "$DATABASE_URL" -f db/schema.sql -f db/seed.sql`.
  2. Implement the Postgres repository driver (`docs/ARCHITECTURE.md` §3).
  3. Point `src/lib/server/uploads.ts` at Supabase Storage / S3 (private bucket).
  4. Optionally switch to Supabase Auth (schema allows NULL `password_hash`).
  5. Set all variables from `.env.example`; `SESSION_SECRET` is mandatory.
  6. Set `NEXT_PUBLIC_SITE_URL`; submit `sitemap.xml` in Search Console.

## Production checklist

- [ ] `SESSION_SECRET` set (≥ 32 chars), `ENABLE_DEMO_ACCOUNTS=false`
- [ ] Demo data removed or clearly separated (`is_demo = true`)
- [ ] First Super Admin created directly in the DB; password rotated
- [ ] Postgres driver live; PITR backups enabled and restore tested
- [ ] Redis rate limiter if running more than one instance
- [ ] Overpass: self-hosted / commercial endpoint (`OVERPASS_URL`)
- [ ] Map tiles: confirm provider terms and attribution for your traffic
- [ ] Legal review: DLD/RERA advertising rules (Trakheesi, BRN/ORN display), PDPL privacy notice, terms of use
- [ ] Monitoring: error tracking and uptime checks
- [ ] Audit log exported to immutable storage on a schedule
