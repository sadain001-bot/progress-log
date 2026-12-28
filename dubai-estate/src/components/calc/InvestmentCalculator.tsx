"use client";
import { useMemo, useState } from "react";
import { Info } from "lucide-react";
import { analyseInvestment, ACQUISITION_DEFAULTS, type InvestmentInputs } from "@/lib/finance";
import { fmtAED, fmtPct, cn } from "@/lib/format";

const DEFAULTS: InvestmentInputs = {
  price: 2_000_000, downPaymentPct: 25, ratePct: 4.49, years: 25, annualRent: 140_000, serviceCharges: 18_000, maintenance: 4_000, otherCosts: 2_000, vacancyPct: 5,
  includeDld: true, includeAgency: true, includeMortgageFees: true,
};

export function InvestmentCalculator({ initial, compact = false }: { initial?: Partial<InvestmentInputs>; compact?: boolean }) {
  const [i, setI] = useState<InvestmentInputs>({ ...DEFAULTS, ...initial });
  const r = useMemo(() => analyseInvestment(i), [i]);
  const set = <K extends keyof InvestmentInputs>(k: K, v: InvestmentInputs[K]) => setI((x) => ({ ...x, [k]: v }));
  const num = (k: keyof InvestmentInputs, label: string, opts: { step?: number; suffix?: string; hint?: string; max?: number } = {}) => (
    <label className="block">
      <span className="label">{label}</span>
      <div className="relative">
        <input type="number" inputMode="decimal" min={0} max={opts.max} step={opts.step ?? 1000} value={Number.isFinite(i[k] as number) ? (i[k] as number) : 0} onChange={(e) => set(k, Math.max(0, Number(e.target.value) || 0) as never)} className="input pr-14" />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-ink-400">{opts.suffix ?? "AED"}</span>
      </div>
      {opts.hint ? <span className="mt-1 block text-[11px] text-ink-400">{opts.hint}</span> : null}
    </label>
  );
  const toggle = (k: "includeDld" | "includeAgency" | "includeMortgageFees", label: string) => <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={i[k]} onChange={(e) => set(k, e.target.checked)} />{label}</label>;

  return (
    <div className={cn("grid gap-6", compact ? "" : "lg:grid-cols-[1fr_1.1fr]")}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {num("price", "Purchase price", { step: 10000 })}
          {num("downPaymentPct", "Down payment", { step: 1, suffix: "%", hint: `= ${fmtAED(r.downPayment)} · UAE LTV caps apply (min. 20% for expats on first property ≤ AED 5M)`, max: 100 })}
          <div className="rounded-xl bg-mist px-3 py-2.5 text-[13px]"><div className="text-[12px] text-ink-400">Mortgage amount</div><div className="font-semibold">{fmtAED(r.loan)}</div></div>
          {num("ratePct", "Interest rate", { step: 0.05, suffix: "% p.a." })}
          {num("years", "Mortgage tenure", { step: 1, suffix: "years", max: 25 })}
          {num("annualRent", "Annual rental income", { step: 1000 })}
          {num("serviceCharges", "Service charges / yr")}
          {num("maintenance", "Maintenance / yr")}
          {num("otherCosts", "Other annual costs", { hint: "Insurance, management, Ejari, DEWA housing fee if landlord-paid" })}
          {num("vacancyPct", "Vacancy allowance", { step: 1, suffix: "%", max: 100 })}
        </div>
        <div className="rounded-xl border border-line p-3">
          <div className="mb-2 text-[12.5px] font-semibold">Acquisition costs included in initial cash</div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {toggle("includeDld", `DLD fee ${ACQUISITION_DEFAULTS.dldFeePct}% + title/trustee fees`)}
            {toggle("includeAgency", `Agency ${ACQUISITION_DEFAULTS.agencyCommissionPct}% + VAT`)}
            {toggle("includeMortgageFees", `Mortgage reg. ${ACQUISITION_DEFAULTS.mortgageRegistrationPct}% + valuation`)}
          </div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Out label="Monthly mortgage payment" v={fmtAED(r.monthlyPayment)} accent />
          <Out label="Annual rental income" v={fmtAED(r.annualRent)} sub={`Effective after vacancy: ${fmtAED(r.effectiveRent)}`} />
          <Out label="Gross rental yield" v={fmtPct(r.grossYield, 2)} />
          <Out label="Est. net rental yield" v={fmtPct(r.netYield, 2)} />
          <Out label="Annual cash flow" v={fmtAED(r.cashFlow)} tone={r.cashFlow >= 0 ? "pos" : "neg"} sub={`${fmtAED(r.cashFlow / 12)} / month`} />
          <Out label="Initial cash requirement" v={fmtAED(r.initialCash)} sub={`Down payment + ${fmtAED(r.acquisition.total)} costs`} />
          <Out label="Cash-on-cash return" v={fmtPct(r.cashOnCash, 2)} tone={r.cashOnCash >= 0 ? "pos" : "neg"} />
          <Out label="Est. ROI incl. principal paid (yr 1)" v={fmtPct(r.roiWithPrincipal, 2)} sub={`Principal repaid yr 1: ${fmtAED(r.principalPaidYear1)}`} />
        </div>
        <div className="rounded-xl border border-line p-4 text-[12.5px] text-ink-600">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-ink"><Info className="h-3.5 w-3.5" />Formulas & assumptions</div>
          <p><b>Gross Rental Yield</b> = (Annual Rental Income ÷ Purchase Price) × 100</p>
          <p><b>Net Rental Yield</b> = ((Annual Rental Income × (1 − vacancy) − Annual Operating Expenses) ÷ Purchase Price) × 100</p>
          <p className="mt-1">Operating expenses = service charges + maintenance + other costs ({fmtAED(r.opex)}). Mortgage interest is <i>excluded</i> from net yield and included in cash flow.</p>
          <p className="mt-1"><b>Included</b> (when ticked): DLD transfer fee {fmtAED(r.acquisition.dld)} · agency commission + VAT {fmtAED(r.acquisition.agency)} · mortgage registration + valuation {fmtAED(r.acquisition.mortgageFees)}.</p>
          <p className="mt-1"><b>Excluded:</b> NOC/developer fees, conveyancing, bank processing/arrangement fee, life & property insurance (unless entered), furnishing, capital appreciation, home-country taxes. Fee rates are indicative — confirm current DLD and lender charges.</p>
        </div>
        <p className="text-[11.5px] text-ink-400">Estimates for illustration only. Not financial or investment advice; asking prices and estimated returns are not guaranteed.</p>
      </div>
    </div>
  );
}

function Out({ label, v, sub, accent, tone }: { label: string; v: string; sub?: string; accent?: boolean; tone?: "pos" | "neg" }) {
  return (
    <div className={cn("rounded-2xl border p-3.5", accent ? "border-navy bg-navy text-white" : "border-line bg-white")}>
      <div className={cn("text-[11.5px]", accent ? "text-white/70" : "text-ink-400")}>{label}</div>
      <div className={cn("mt-0.5 font-display text-[20px] font-semibold tracking-tight", tone === "pos" && "text-emerald-700", tone === "neg" && "text-red-600")} data-testid={`calc-${label}`}>{v}</div>
      {sub ? <div className={cn("text-[11px]", accent ? "text-white/60" : "text-ink-400")}>{sub}</div> : null}
    </div>
  );
}
