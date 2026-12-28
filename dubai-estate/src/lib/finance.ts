/** Financial formulas used across the platform (pure, unit-tested). */

/** Standard amortising monthly payment. rate = annual % (e.g. 4.5), years = tenure. */
export function monthlyMortgage(principal: number, annualRatePct: number, years: number): number {
  if (principal <= 0 || years <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  const n = years * 12;
  if (r === 0) return principal / n;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

/** Gross Rental Yield = (Annual Rental Income / Purchase Price) × 100 */
export const grossYield = (annualRent: number, price: number) => (price > 0 ? (annualRent / price) * 100 : 0);

/** Net Rental Yield = ((Annual Rental Income − Annual Operating Expenses) / Purchase Price) × 100 */
export const netYield = (annualRent: number, annualOpex: number, price: number) => (price > 0 ? ((annualRent - annualOpex) / price) * 100 : 0);

/** Indicative Dubai acquisition costs (configurable; verify current rates with DLD / lender). */
export const ACQUISITION_DEFAULTS = {
  dldFeePct: 4,
  dldAdminFee: 580,
  trusteeFee: 4200,
  agencyCommissionPct: 2,
  mortgageRegistrationPct: 0.25,
  mortgageRegistrationAdmin: 290,
  valuationFee: 3150,
  vatPct: 5,
};

export interface InvestmentInputs {
  price: number; downPaymentPct: number; ratePct: number; years: number; annualRent: number;
  serviceCharges: number; maintenance: number; otherCosts: number; vacancyPct: number;
  includeDld: boolean; includeAgency: boolean; includeMortgageFees: boolean;
}

export function analyseInvestment(i: InvestmentInputs) {
  const down = (i.price * i.downPaymentPct) / 100;
  const loan = Math.max(0, i.price - down);
  const monthly = monthlyMortgage(loan, i.ratePct, i.years);
  const annualDebt = monthly * 12;
  const effectiveRent = i.annualRent * (1 - i.vacancyPct / 100);
  const opex = i.serviceCharges + i.maintenance + i.otherCosts;
  const A = ACQUISITION_DEFAULTS;
  const dld = i.includeDld ? (i.price * A.dldFeePct) / 100 + A.dldAdminFee + A.trusteeFee : 0;
  const agency = i.includeAgency ? ((i.price * A.agencyCommissionPct) / 100) * (1 + A.vatPct / 100) : 0;
  const mortgageFees = i.includeMortgageFees && loan > 0 ? (loan * A.mortgageRegistrationPct) / 100 + A.mortgageRegistrationAdmin + A.valuationFee : 0;
  const acquisition = dld + agency + mortgageFees;
  const initialCash = down + acquisition;
  const cashFlow = effectiveRent - opex - annualDebt;
  let bal = loan, principalPaid = 0;
  const r = i.ratePct / 100 / 12;
  for (let m = 0; m < 12 && bal > 0; m++) {
    const p = Math.min(bal, monthly - bal * r);
    principalPaid += p;
    bal -= p;
  }
  return {
    downPayment: down, loan, monthlyPayment: monthly, annualDebtService: annualDebt, annualRent: i.annualRent, effectiveRent, opex,
    grossYield: grossYield(i.annualRent, i.price), netYield: netYield(effectiveRent, opex, i.price), cashFlow,
    acquisition: { dld, agency, mortgageFees, total: acquisition }, initialCash,
    cashOnCash: initialCash > 0 ? (cashFlow / initialCash) * 100 : 0,
    roiWithPrincipal: initialCash > 0 ? ((cashFlow + principalPaid) / initialCash) * 100 : 0,
    principalPaidYear1: principalPaid,
  };
}

/** Estimated annual ownership costs for a listing. */
export function ownershipCosts(sizeSqft: number, serviceChargePsf?: number) {
  const service = serviceChargePsf ? sizeSqft * serviceChargePsf : undefined;
  const maintenance = Math.round(sizeSqft * 3); // platform assumption: AED 3 / sq ft / yr
  return { service, maintenance, total: service !== undefined ? service + maintenance : undefined };
}
