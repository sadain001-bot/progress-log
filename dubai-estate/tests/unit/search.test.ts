import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNaturalQuery, parseFilters, applyFilters, filtersToQuery } from "../../src/lib/search";
import { COMMUNITIES } from "../../src/lib/data/communities";
import { DEVELOPERS, PROJECTS_REAL } from "../../src/lib/data/developers";
import { BUILDINGS, PROPERTIES } from "../../src/lib/data/demo";

const ctx = { communities: COMMUNITIES, buildings: BUILDINGS, developers: DEVELOPERS, projects: PROJECTS_REAL };

test("NL parser: the brief's example query", () => {
  const r = parseNaturalQuery("Find me a 2-bedroom apartment in Dubai South under AED 1.3 million with good rental potential.", ctx);
  assert.equal(r.filters.transaction, "sale");
  assert.deepEqual(r.filters.beds, [2]);
  assert.equal(r.filters.community, "dubai-south");
  assert.equal(r.filters.maxPrice, 1_300_000);
  assert.deepEqual(r.filters.types, ["apartment"]);
  assert.equal(r.filters.sort, "yield-desc");
  assert.ok(r.intent.investment);
});

test("NL parser: rentals, aliases and monthly budgets", () => {
  const r = parseNaturalQuery("furnished studio for rent in JVC under 6k per month", ctx);
  assert.equal(r.filters.transaction, "rent");
  assert.equal(r.filters.rentPeriod, "monthly");
  assert.equal(r.filters.community, "jumeirah-village-circle");
  assert.deepEqual(r.filters.beds, [0]);
  assert.equal(r.filters.maxPrice, 6000);
  assert.equal(r.filters.furnishing, "furnished");
});

test("filter parsing rejects junk and round-trips", () => {
  const f = parseFilters(new URLSearchParams("transaction=sale&beds=2,x,9&types=villa,hack&minPrice=-5&sort=evil"));
  assert.deepEqual(f.beds, [2]);
  assert.deepEqual(f.types, ["villa"]);
  assert.equal(f.minPrice, undefined);
  assert.equal(f.sort, undefined);
  assert.equal(parseFilters(new URLSearchParams("")).beds, undefined, "empty beds must not become studio");
  const q = filtersToQuery({ transaction: "rent", beds: [1, 2], community: "dubai-marina" });
  assert.deepEqual(parseFilters(new URLSearchParams(q)), { ...parseFilters(new URLSearchParams("")), transaction: "rent", beds: [1, 2], community: "dubai-marina" });
});

test("applyFilters respects transaction, area, price and beds", () => {
  const res = applyFilters(PROPERTIES, { transaction: "sale", community: "dubai-south", maxPrice: 1_300_000, beds: [2] }, ctx);
  const ds = COMMUNITIES.find((c) => c.slug === "dubai-south")!;
  for (const p of res) {
    assert.equal(p.transaction, "sale");
    assert.equal(p.communityId, ds.id);
    assert.ok(p.price <= 1_300_000);
    assert.equal(p.bedrooms, 2);
  }
  assert.ok(applyFilters(PROPERTIES, { transaction: "rent", rentPeriod: "monthly", maxPrice: 5000 }, ctx).every((p) => p.price <= 60_000));
});
