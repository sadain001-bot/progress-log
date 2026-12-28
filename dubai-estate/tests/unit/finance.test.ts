import { test } from "node:test";
import assert from "node:assert/strict";
import { monthlyMortgage, grossYield, netYield, analyseInvestment } from "../../src/lib/finance";

test("monthly mortgage matches standard amortisation", () => {
  assert.ok(Math.abs(monthlyMortgage(1_500_000, 4.5, 25) - 8337.53) < 0.5); // AED 1.5M, 4.5%, 25y
  assert.equal(monthlyMortgage(1_200_000, 0, 10), 10_000);
  assert.equal(monthlyMortgage(0, 4, 25), 0);
});

test("gross and net yield formulas", () => {
  assert.equal(grossYield(100_000, 2_000_000), 5);
  assert.equal(netYield(100_000, 20_000, 2_000_000), 4);
  assert.equal(grossYield(100_000, 0), 0);
});

test("investment analysis includes acquisition costs only when toggled", () => {
  const base = { price: 2_000_000, downPaymentPct: 25, ratePct: 4.5, years: 25, annualRent: 140_000, serviceCharges: 18_000, maintenance: 4_000, otherCosts: 2_000, vacancyPct: 0, includeDld: false, includeAgency: false, includeMortgageFees: false };
  const r0 = analyseInvestment(base);
  assert.equal(r0.initialCash, 500_000);
  assert.equal(r0.loan, 1_500_000);
  assert.ok(Math.abs(r0.grossYield - 7) < 1e-9);
  assert.ok(Math.abs(r0.netYield - 5.8) < 1e-9);
  const r1 = analyseInvestment({ ...base, includeDld: true });
  assert.ok(r1.acquisition.dld >= 80_000, "DLD 4% of 2M = 80k plus fees");
  assert.ok(r1.initialCash > r0.initialCash);
  assert.ok(r0.principalPaidYear1 > 0 && r0.principalPaidYear1 < 1_500_000);
});
