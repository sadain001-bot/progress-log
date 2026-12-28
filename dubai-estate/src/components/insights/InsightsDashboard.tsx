"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, X } from "lucide-react";
import { BarsChart, TrendChart, PALETTE } from "../charts/Charts";
import { DataBadge, SourceNote } from "../ui/DataBadge";
import type { MarketPoint } from "@/lib/types";
import { fmtAED, fmtNum, fmtPct, cn } from "@/lib/format";

export interface AreaRow { slug: string; name: string; salePsf: number | null; avgSale: number | null; avgRent: number | null; yield: number | null; sale: number; rent: number; growth: number; series: MarketPoint[]; aptAvg: number | null }
type SortKey = "name" | "salePsf" | "avgSale" | "avgRent" | "yield" | "growth" | "sale";
const short = (n: string) => n.replace("Jumeirah Village Circle", "JVC").replace("Jumeirah Lake Towers", "JLT").replace("Dubai Silicon Oasis", "DSO").replace("Dubai Creek Harbour", "Creek Harbour").replace("Dubai Hills Estate", "Dubai Hills");

export function InsightsDashboard({ rows, initialCompare, offPlanVsReady }: { rows: AreaRow[]; initialCompare: string[]; offPlanVsReady: { offPlan: { count: number; psf: number | null }; ready: { count: number; psf: number | null } } }) {
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "salePsf", dir: -1 });
  const [cmp, setCmp] = useState<string[]>(initialCompare);
  const [metric, setMetric] = useState<"avgSalePsf" | "avgAnnualRent" | "grossYield" | "avgSalePrice">("avgSalePsf");
  const sorted = useMemo(() => [...rows].sort((a, b) => {
    const va = a[sort.k] ?? -Infinity, vb = b[sort.k] ?? -Infinity;
    return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
  }), [rows, sort]);
  const bar = (k: "salePsf" | "avgRent" | "yield" | "avgSale") => [...rows].filter((r) => r[k]).sort((a, b) => (b[k] ?? 0) - (a[k] ?? 0)).map((r) => ({ name: short(r.name), v: k === "yield" ? +r[k]!.toFixed(2) : Math.round(r[k]!) }));
  const top = [...rows].sort((a, b) => b.growth - a.growth).slice(0, 5);
  const priced = rows.filter((r) => r.salePsf);
  const affordable = [...priced].sort((a, b) => (a.salePsf ?? 0) - (b.salePsf ?? 0)).slice(0, 5);
  const premium = [...priced].sort((a, b) => (b.salePsf ?? 0) - (a.salePsf ?? 0)).slice(0, 5);
  const cmpRows = cmp.map((s) => rows.find((r) => r.slug === s)).filter((r): r is AreaRow => !!r);
  const trend = cmpRows[0]?.series.map((p, i) => Object.fromEntries([["period", p.period], ...cmpRows.map((r) => [r.slug, r.series[i]?.[metric]])])) ?? [];
  const metricLabel = { avgSalePsf: "Avg asking AED / sq ft", avgAnnualRent: "Avg asking annual rent (AED)", grossYield: "Gross yield (%)", avgSalePrice: "Avg asking sale price (AED)" }[metric];
  const th = (k: SortKey, l: string) => <th className="px-3 py-2.5 font-medium"><button onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : -1 }))} className="inline-flex items-center gap-1 hover:text-ink">{l}<ArrowUpDown className={cn("h-3 w-3", sort.k === k ? "text-navy" : "text-ink-300")} /></button></th>;
  const metrics: [string, (r: AreaRow) => string][] = [
    ["Avg apartment asking price", (r) => fmtAED(r.aptAvg, { compact: true })],
    ["Avg asking annual rent", (r) => fmtAED(r.avgRent, { compact: true })],
    ["Avg sale price / sq ft", (r) => (r.salePsf ? `AED ${fmtNum(r.salePsf)}` : "—")],
    ["Est. gross rental yield", (r) => fmtPct(r.yield)],
    ["Availability (sale / rent)", (r) => `${r.sale} / ${r.rent}`],
    ["Asking AED/sq ft change, 12 qtrs (DEMO)", (r) => `${r.growth > 0 ? "+" : ""}${r.growth.toFixed(1)}%`],
  ];

  return (
    <div className="mt-8 space-y-10">
      <section className="card p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div><h2 className="font-display text-[20px] font-semibold">Compare communities</h2><p className="text-[13px] text-ink-400">Select up to 4 areas.</p></div>
          <select aria-label="Add community" value="" onChange={(e) => { const v = e.target.value; if (v) setCmp((c) => (c.includes(v) || c.length >= 4 ? c : [...c, v])); }} className="chip outline-none">
            <option value="">+ Add community</option>
            {rows.filter((r) => !cmp.includes(r.slug)).map((r) => <option key={r.slug} value={r.slug}>{r.name}</option>)}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{cmpRows.map((r, i) => <span key={r.slug} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[13px]"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PALETTE[i] }} />{r.name}<button aria-label={`Remove ${r.name}`} onClick={() => setCmp((c) => c.filter((x) => x !== r.slug))}><X className="h-3.5 w-3.5 text-ink-400" /></button></span>)}</div>
        {cmpRows.length ? (
          <>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13.5px]">
                <thead><tr className="text-left text-[12px] text-ink-400"><th className="py-2 font-medium">Metric</th>{cmpRows.map((r) => <th key={r.slug} className="font-medium text-ink">{r.name}</th>)}</tr></thead>
                <tbody>{metrics.map(([k, f]) => <tr key={k} className="border-t border-line"><td className="py-2.5 text-ink-500">{k}</td>{cmpRows.map((r) => <td key={r.slug} className="font-semibold">{f(r)}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <div className="mt-6">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-[13px] font-semibold">Historical trends:</span>
                {(["avgSalePsf", "avgSalePrice", "avgAnnualRent", "grossYield"] as const).map((m) => <button key={m} onClick={() => setMetric(m)} className={cn("chip h-8", metric === m && "chip-active")}>{{ avgSalePsf: "Price / sq ft", avgSalePrice: "Sale price", avgAnnualRent: "Rent", grossYield: "Yield" }[m]}</button>)}
                <DataBadge v="demo" />
              </div>
              <TrendChart data={trend} x="period" series={cmpRows.map((r, i) => ({ key: r.slug, label: r.name, color: PALETTE[i] }))} pct={metric === "grossYield"} unit={metric === "grossYield" ? "" : "AED "} height={300} />
              <p className="mt-1 text-[12px] text-ink-400">{metricLabel} · DEMO historical series (illustrative)</p>
            </div>
          </>
        ) : <p className="mt-4 text-ink-400">Add a community to compare.</p>}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Chart title="Average asking price per sq ft by area (AED)"><BarsChart data={bar("salePsf")} x="name" series={[{ key: "v", label: "AED / sq ft" }]} horizontal height={460} unit="AED " /></Chart>
        <Chart title="Estimated gross rental yield by area"><BarsChart data={bar("yield")} x="name" series={[{ key: "v", label: "Yield %", color: "#8D5A97" }]} horizontal height={460} pct /></Chart>
        <Chart title="Average asking annual rent by area (AED)"><BarsChart data={bar("avgRent")} x="name" series={[{ key: "v", label: "AED / yr", color: "#2A9D8F" }]} horizontal height={460} unit="AED " /></Chart>
        <Chart title="Average asking sale price by area (AED)"><BarsChart data={bar("avgSale")} x="name" series={[{ key: "v", label: "AED", color: "#B08D57" }]} horizontal height={460} unit="AED " /></Chart>
      </section>
      <SourceNote v="demo" source="Platform asking prices (DEMO listings). Yields = avg asking rent/sq ft ÷ avg asking sale price/sq ft." period="Live" />

      <section className="grid gap-4 md:grid-cols-3">
        <ListCard title="Top performing (demo series growth)" rows={top.map((r) => [r.name, r.slug, `${r.growth > 0 ? "+" : ""}${r.growth.toFixed(1)}%`])} />
        <ListCard title="Most affordable (AED / sq ft)" rows={affordable.map((r) => [r.name, r.slug, `AED ${fmtNum(r.salePsf)}`])} />
        <ListCard title="Premium communities (AED / sq ft)" rows={premium.map((r) => [r.name, r.slug, `AED ${fmtNum(r.salePsf)}`])} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="card p-5">
          <div className="font-display text-[17px] font-semibold">Off-plan vs ready (sale listings)</div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-gold-50 p-4"><div className="text-[12px] text-ink-500">Off-plan</div><div className="font-display text-[22px] font-semibold">{offPlanVsReady.offPlan.count}</div><div className="text-[12.5px]">{offPlanVsReady.offPlan.psf ? `AED ${fmtNum(offPlanVsReady.offPlan.psf)}/sq ft` : "—"}</div></div>
            <div className="rounded-xl bg-navy-50 p-4"><div className="text-[12px] text-ink-500">Ready</div><div className="font-display text-[22px] font-semibold">{offPlanVsReady.ready.count}</div><div className="text-[12.5px]">{offPlanVsReady.ready.psf ? `AED ${fmtNum(offPlanVsReady.ready.psf)}/sq ft` : "—"}</div></div>
          </div>
          <p className="mt-2 text-[11.5px] text-ink-400">Mix differs by area — compare like-for-like communities before drawing conclusions.</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between"><div className="font-display text-[17px] font-semibold">Transaction volumes</div><DataBadge v="unavailable" /></div>
          <p className="mt-3 text-[14px] text-ink-500">Registered sales and mortgage volumes require an authorised Dubai Land Department data feed (DLD Open Data / Dubai Pulse or a data agreement). The integration layer is ready — see <Link href="/data-sources" className="link">Data sources</Link>. We do not estimate or display transaction volumes without official data.</p>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="p-5 pb-0"><h2 className="font-display text-[20px] font-semibold">All communities</h2><p className="text-[13px] text-ink-400">Click a column to sort.</p></div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13.5px]">
            <thead className="bg-mist text-left text-[12px] text-ink-500"><tr>{th("name", "Community")}{th("salePsf", "AED / sq ft")}{th("avgSale", "Avg sale price")}{th("avgRent", "Avg rent / yr")}{th("yield", "Est. yield")}{th("growth", "Δ 12 qtrs (demo)")}{th("sale", "Listings")}</tr></thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.slug} className="border-t border-line hover:bg-mist/50">
                  <td className="px-3 py-2.5"><Link className="font-medium hover:text-navy" href={`/dubai/areas/${r.slug}`}>{r.name}</Link></td>
                  <td className="px-3">{r.salePsf ? fmtNum(r.salePsf) : "—"}</td>
                  <td className="px-3">{fmtAED(r.avgSale, { compact: true })}</td>
                  <td className="px-3">{fmtAED(r.avgRent, { compact: true })}</td>
                  <td className="px-3">{fmtPct(r.yield)}</td>
                  <td className={cn("px-3", r.growth >= 0 ? "text-emerald-700" : "text-red-600")}>{r.growth > 0 ? "+" : ""}{r.growth.toFixed(1)}%</td>
                  <td className="px-3">{r.sale + r.rent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Chart({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="card p-5"><div className="mb-3 flex items-center justify-between gap-2"><div className="font-display text-[16px] font-semibold">{title}</div><DataBadge v="demo" label="Asking · demo" /></div>{children}</div>;
}
function ListCard({ title, rows }: { title: string; rows: [string, string, string][] }) {
  return <div className="card p-5"><div className="font-display text-[16px] font-semibold">{title}</div><ol className="mt-3 space-y-2">{rows.map(([n, s, v], i) => <li key={s}><Link href={`/dubai/areas/${s}`} className="flex items-center gap-3 text-[14px] hover:text-navy"><span className="grid h-6 w-6 place-items-center rounded-full bg-mist text-[11px] font-semibold">{i + 1}</span>{n}<span className="ml-auto font-semibold">{v}</span></Link></li>)}</ol></div>;
}
