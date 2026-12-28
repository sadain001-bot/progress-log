import { test } from "node:test";
import assert from "node:assert/strict";
import { COMMUNITIES } from "../../src/lib/data/communities";
import { BUILDINGS, PROPERTIES, MARKET_SERIES } from "../../src/lib/data/demo";
import { pointInPolygon } from "../../src/lib/data/geo";
import { askingStats } from "../../src/lib/stats";

test("every generated record is labelled demo", () => {
  assert.ok(PROPERTIES.length > 200);
  assert.ok(PROPERTIES.every((p) => p.isDemo && p.verification === "demo" && p.title && p.agentId));
  assert.ok(BUILDINGS.every((b) => b.isDemo));
  assert.ok(MARKET_SERIES.every((m) => m.isDemo && m.basis === "asking"));
});

test("communities are inside Dubai and buildings sit inside their community outline", () => {
  for (const c of COMMUNITIES) {
    assert.ok(c.center[0] > 54.85 && c.center[0] < 55.7 && c.center[1] > 24.6 && c.center[1] < 25.45, c.slug);
    assert.equal(c.boundaryVerification, "estimated");
  }
  for (const b of BUILDINGS) {
    const c = COMMUNITIES.find((x) => x.id === b.communityId)!;
    assert.ok(pointInPolygon(b.location, c.boundary), `${b.name} outside ${c.name}`);
  }
});

test("no off-plan rentals and unique listing IDs", () => {
  assert.ok(!PROPERTIES.some((p) => p.transaction === "rent" && p.completion === "off-plan"));
  assert.equal(new Set(PROPERTIES.map((p) => p.id)).size, PROPERTIES.length);
});

test("asking stats compute yield from per-sq-ft averages", () => {
  const st = askingStats(PROPERTIES);
  assert.ok(st.avgSalePsf! > 500 && st.avgSalePsf! < 5000);
  assert.ok(st.estGrossYield! > 3 && st.estGrossYield! < 12);
  assert.equal(st.saleCount + st.rentCount, PROPERTIES.length);
});
