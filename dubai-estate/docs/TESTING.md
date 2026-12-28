# Testing

```bash
npm run typecheck
npm test                                                  # unit tests
npm run build && SESSION_SECRET=$(openssl rand -base64 48) npm start &
BASE_URL=http://localhost:3000 npm run test:e2e           # needs: npm i -D playwright && npx playwright install chromium
createdb dubai_test && psql -d dubai_test -v ON_ERROR_STOP=1 -f db/schema.sql -f db/seed.sql   # needs PostGIS
```

## Coverage

**Unit (11)** — mortgage amortisation, gross/net yield formulas, acquisition-cost toggles; NL parser on the brief's example query, rentals / aliases / monthly budgets, junk-input rejection, URL round-trip, filter correctness; data integrity (all generated records DEMO-labelled, coordinates in Dubai, buildings inside their community outline, no off-plan rentals, unique IDs, sane stats).

**End-to-end (48)** — every public route 200 and a real 404; autocomplete, search API, AI search, split view + bedroom filter; **full map journey city → Dubai South → building → listing**; live calculator, enquiry, save/compare, Sell → approval queue, assistant; security (admin redirect, 401/403, CSRF block, 422 on invalid input, upload path traversal blocked, security headers); admin login, approval with permit, audit-logged price update, CSV dry-run catching bad rows, CSV export; mobile menu without horizontal overflow; no uncaught client errors.

**Database** — schema + seed load on PostgreSQL 16 + PostGIS 3; publish-without-permit, audit-log update and false "verified" all rejected; point-in-polygon resolves (55.17, 24.88) to Dubai South.

## Latest results

| Suite | Result |
|---|---|
| TypeScript | pass |
| Unit | 11 / 11 |
| E2E (production build) | 48 / 48 |
| Schema + seed on PostGIS | pass; constraints verified |

The CI sandbox blocks map-tile and image hosts, so tests confirm overlays at real coordinates and graceful image fallbacks; in a normal browser the OSM basemap and photos load.
