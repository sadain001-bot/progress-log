# Architecture, data strategy and controls

## 1. Status

| Phase | Scope | Status |
|---|---|---|
| 1. Foundation | Next.js / TS / Tailwind, design system, layout, auth, DB schema | Done |
| 2. Directory | Areas, buildings, projects, developers, listings, detail pages | Done |
| 3. Interactive map | MapLibre + OSM, community outlines, building markers, clustering, map ↔ list sync | Done |
| 4. Market intelligence | Asking-price stats, yields, demo trends, area comparison, 5 chart types | Done |
| 5. Admin | Listings CRUD, approvals, enquiries, catalog, agents, RBAC, market data, CSV import/export, audit log | Done |
| 6. Advanced | AI search, AI assistant, alerts, comparison, WhatsApp, recommendations | Done (Claude when a key is set, otherwise rules) |
| 7. Test & deploy | Unit + 48 e2e checks, security headers, SEO, build | Done locally; production deploy needs the owner's hosting accounts |
| Next | Postgres repository driver, official GeoJSON boundaries, DLD / Ejari feeds, email / WhatsApp Business provider, Redis rate limiting | Needs external access |

## 2. Architecture

```
Browser ──► Next.js App Router (server-rendered pages + client islands)
              ├─ /map  MapLibre GL (OSM vector tiles) + supercluster
              ├─ Recharts analytics
              └─ forms → REST API routes (/api/*)
         Service layer (src/lib/server)
              ├─ repo.ts       read queries, stats, map GeoJSON, autocomplete
              ├─ admin.ts      validation, duplicate detection, CSV
              ├─ auth.ts       JWT session (HS256, httpOnly cookie), RBAC
              ├─ security.ts   CSRF origin check, rate limit, zod parsing, error mapping
              ├─ uploads.ts    magic-byte image validation, random names
              ├─ pois.ts       OSM Overpass (cached) → curated fallback
              ├─ ai.ts         Claude structured outputs → rule-based fallback
              └─ store.ts      persistence driver (file | memory) — next: postgres
```

Stack choices: **MapLibre + OpenFreeMap (OSM)** gives a real geographic map with no API key (swap via `NEXT_PUBLIC_MAP_STYLE_URL`). **Pluggable persistence** runs with zero infrastructure on a JSON store; `db/schema.sql` is the production schema, tested on PostgreSQL 16 + PostGIS 3.

## 3. Data model (`db/schema.sql`)

25 domain tables: users, roles, agencies, agents, areas, communities, developers, developer_communities, projects, buildings, building_images, amenities, building_amenities, properties, property_images, property_features, price_history, property_transactions, rental_records, market_statistics, property_enquiries, favourites (+ `saved_properties` view), saved_searches, property_submissions, data_sources, data_import_logs, audit_logs.

**Controls enforced in the database** (each tested against live Postgres):
- `publish_requires_permit` — a real listing cannot be published without a DLD permit number.
- `verified_requires_permit` — a listing can't be labelled verified unless its permit is verified.
- `verified_needs_transaction_basis` — "verified" market statistics must be transaction-based; asking and transaction data never mix.
- Duplicate guards — unique live permit, unique building name per community, PostGIS trigger blocking same-type buildings within 15 m.
- Audit log is append-only (UPDATE / DELETE raise an error); every price change is captured into `price_history`.

**Postgres driver (next step):** implement `src/lib/server/repo.ts` and the API mutations against `DATABASE_URL` (postgres.js or Supabase client). Load data with `psql -f db/schema.sql -f db/seed.sql`.

## 4. API keys and external access

| Integration | Needed for | Without it |
|---|---|---|
| `SESSION_SECRET` | Production auth | Required — production refuses to sign sessions without it (fail-closed) |
| Map style key (optional) | Branded / high-volume basemap | Default OSM style works with no key |
| `ANTHROPIC_API_KEY` | Claude-powered NL search & assistant | Rule-based engines work |
| `RESEND_API_KEY` | Email price alerts | Events logged; in-app alerts work |
| Overpass instance | Live nearby facilities at scale | Public instance + curated fallback |
| Supabase / Postgres | Multi-instance persistence, storage | File store works on a single instance |

## 5. Restricted data sources (not assumed)

| Source | Reality | Built instead |
|---|---|---|
| DLD registered transactions / Dubai REST | Needs DLD Open Data / Dubai Pulse terms or an authorised agreement | `property_transactions` table, import pipeline with logs; UI shows "Unavailable — requires DLD feed". Nothing fabricated. |
| Ejari / RERA Rental Index | Authorised access | `rental_records` table and integration slot |
| Trakheesi permit validation | Authorised API | Permit fields, publish gate, admin-only "verified" flag, DB constraint |
| Third-party portals | Scraping prohibited | Own listings, agent submissions, CSV import, licensed feeds |
| Official community boundaries | Dubai Municipality / DLD GeoJSON to be sourced | Approximate outlines labelled "Approx. boundary" |
| Building specifications | No verified source for demo buildings | Demo buildings fictional and labelled; real projects listed as reference only |

## 6. Security and compliance controls

| Risk | Control |
|---|---|
| Unauthorised access | JWT httpOnly SameSite=Lax cookie (8 h); edge middleware gate + server-side permission check on every admin route; deactivated users lose access immediately |
| Privilege misuse | 6 roles with a permission matrix; agents edit only their own listings and cannot publish; users cannot change their own role; at least one Super Admin enforced |
| CSRF | Same-origin check on every cookie-authenticated mutation + SameSite cookies |
| Injection / XSS | Zod validation on all inputs, control-character stripping, React escaping, JSON-LD escaping, strict CSP, CSV formula-injection neutralising |
| Brute force / abuse | Per-IP and per-account rate limits; honeypots on public forms |
| Malicious uploads | 5 MB × 8 files max, magic-byte sniffing, random filenames, stored outside `/public`, served with `nosniff` and `default-src 'none'` |
| Unverified listings | Approval queue; permit required to publish (app + DB) |
| Misleading data | Verification label on every metric; demo banner; disclaimer on every listing; asking vs transaction separated |
| Audit trail | Logins (incl. failures), listing create/update/price/status/delete, approvals, role changes, imports, exports, catalog edits, uploads |
| Privacy (UAE PDPL) | Consent on enquiry and submission forms; personal data in role-scoped admin views only |

**Exception report:** the admin dashboard shows "live non-demo listings without verified permit" — target zero.

## 7. Known limitations

- File store suits a single instance only; on serverless use Postgres (or `DATA_DRIVER=memory` for previews).
- In-memory rate limiter is per instance; use Redis / Upstash for more than one.
- Historical charts use demo series until monthly asking snapshots or DLD data accumulate.
- Property photos are illustrative stock images (Unsplash licence), labelled as such.
