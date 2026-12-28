# Manzil Intelligence — Dubai Real Estate Discovery & Intelligence Platform

A Next.js 15 + TypeScript platform for exploring Dubai on a real map: community → building → listing, with prices, rents, yields, nearby facilities and market analytics. Every number is labelled **verified / indicative / estimated / demo / unavailable**.

> **Demo build.** Buildings, listings, agents, permits, prices and historical trends are **fictional demo data**, each labelled DEMO. Community centres and landmarks use real coordinates; community boundaries are approximate. Real developers and projects appear for reference only, with no partnership implied.

## Quick start (no database or API keys needed)

```bash
cd dubai-estate
npm install
npm run dev        # http://localhost:3000
```

Demo logins (password `Demo@12345`): `superadmin@demo.ae`, `admin@demo.ae`, `manager@demo.ae`, `agent@demo.ae`, `content@demo.ae`, `user@demo.ae`.

Data persists in `./.data/store.json`; delete that folder to reset to the demo seed.

## What's included

| Area | Where |
|---|---|
| Interactive Dubai map: community outlines, building markers, clustered price pills, live filters, area → building → listing panels, nearby facilities | `/map` |
| Buy / Rent search: autocomplete, recent searches, AI (natural-language) search, grid / list / map / split views, sorting, saved searches & price alerts | `/buy`, `/rent`, `/search?nl=…` |
| Area intelligence pages (overview, stats, map, 5 charts, facilities, investment analysis, listings) | `/dubai/areas/[slug]` |
| Building pages (specs, amenities, service charges, 5 analytics charts with bedroom filter, listings, enquiry) | `/dubai/buildings/[slug]` |
| Listing pages (gallery + full-screen viewer, financials, investment calculator, WhatsApp / email / call, viewing request, permit display) | `/dubai/property/[id]` |
| Projects & developer directory (no partnership implied) | `/dubai/projects`, `/dubai/developers` |
| Market insights: by-area charts, sortable table, compare up to 4 communities | `/insights` |
| Investment calculator (DLD, agency and mortgage fees shown as included / excluded) | `/calculator` |
| Property comparison (up to 4), favourites | `/compare`, `/saved` |
| AI area assistant + recommendation engine | `/assistant` |
| Sell submission with secure photo upload → approval queue | `/sell` |
| Admin: listings CRUD, price updates, approvals, enquiries, catalog, agents, users & roles, market data, CSV import/export, audit log | `/admin` |

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm run typecheck` | Strict TypeScript check |
| `npm test` | Unit tests (finance formulas, NL parser, filters, data integrity) |
| `npm run test:e2e` | 48 end-to-end browser checks (needs a running server + Playwright) |
| `npm run db:seed-sql` | Regenerate `db/seed.sql` from the demo dataset |

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — architecture, data model, data sources and limits, security controls
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Vercel + Supabase/PostGIS deployment and production checklist
- [`docs/TESTING.md`](docs/TESTING.md) — test strategy, coverage and latest results
- [`db/schema.sql`](db/schema.sql) — PostgreSQL 15 + PostGIS schema (validated) · [`db/seed.sql`](db/seed.sql) demo seed
