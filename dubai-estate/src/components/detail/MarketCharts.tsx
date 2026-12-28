"use client";
import { useState } from "react";
import { TrendChart, BarsChart } from "../charts/Charts";
import { DataBadge, SourceNote } from "../ui/DataBadge";
import type { MarketPoint } from "@/lib/types";
import { cn } from "@/lib/format";

/** Five standard analytics charts for areas and buildings. */
export function MarketCharts({ points, byBeds, scopeLabel }: { points: MarketPoint[]; byBeds: { label: string; sale: number; rent: number; avgSale?: number; avgRent?: number }[]; scopeLabel: string }) {
  const [bed, setBed] = useState("all");
  const shown = bed === "all" ? byBeds : byBeds.filter((b) => b.label === bed);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[12.5px] text-ink-400">Bedrooms:</span>
        {["all", ...byBeds.map((b) => b.label)].map((l) => <button key={l} onClick={() => setBed(l)} className={cn("chip h-8", bed === l && "chip-active")} aria-pressed={bed === l}>{l === "all" ? "All" : l}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="1 · Historical sale prices (avg asking, AED)" demo><TrendChart data={points} x="period" series={[{ key: "avgSalePrice", label: "Avg asking sale price" }]} unit="AED " area /></ChartCard>
        <ChartCard title="2 · Historical rental prices (avg asking, AED / yr)" demo><TrendChart data={points} x="period" series={[{ key: "avgAnnualRent", label: "Avg asking annual rent", color: "#2A9D8F" }]} unit="AED " area /></ChartCard>
        <ChartCard title="3 · Average price per sq ft (AED)" demo><TrendChart data={points} x="period" series={[{ key: "avgSalePsf", label: "AED / sq ft", color: "#B08D57" }]} unit="AED " /></ChartCard>
        <ChartCard title="4 · Estimated gross rental yield" demo><TrendChart data={points} x="period" series={[{ key: "grossYield", label: "Gross yield %", color: "#8D5A97" }]} pct /></ChartCard>
        <ChartCard title={`5 · Live listings by bedroom configuration${bed !== "all" ? ` — ${bed}` : ""}`} live className="lg:col-span-2">
          <BarsChart data={shown} x="label" series={[{ key: "sale", label: "For sale" }, { key: "rent", label: "For rent", color: "#2A9D8F" }]} height={220} />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead><tr className="text-left text-ink-400"><th className="py-1.5 font-medium">Config</th><th className="font-medium">For sale</th><th className="font-medium">Avg asking price</th><th className="font-medium">For rent</th><th className="font-medium">Avg asking rent / yr</th></tr></thead>
              <tbody>{shown.map((b) => <tr key={b.label} className="border-t border-line"><td className="py-1.5 font-medium">{b.label}</td><td>{b.sale}</td><td>{b.avgSale ? `AED ${Math.round(b.avgSale).toLocaleString()}` : "—"}</td><td>{b.rent}</td><td>{b.avgRent ? `AED ${Math.round(b.avgRent).toLocaleString()}` : "—"}</td></tr>)}</tbody>
            </table>
          </div>
        </ChartCard>
      </div>
      <SourceNote v="demo" source={`Charts 1–4: DEMO historical series for ${scopeLabel} (illustrative, not real market data). Chart 5: live platform listings.`} period="2023-Q4 to 2026-Q3 · asking-price basis" />
      <div className="rounded-xl border border-line bg-mist/60 p-3 text-[12.5px] text-ink-500"><strong>Recently sold / registered transactions:</strong> <DataBadge v="unavailable" /> Not shown — requires an authorised Dubai Land Department transaction feed. Asking prices are never presented as transaction prices.</div>
    </div>
  );
}

function ChartCard({ title, children, demo, live, className }: { title: string; children: React.ReactNode; demo?: boolean; live?: boolean; className?: string }) {
  return <div className={cn("card p-4", className)}><div className="mb-2 flex items-center justify-between gap-2"><div className="text-[13.5px] font-semibold">{title}</div>{demo ? <DataBadge v="demo" /> : live ? <DataBadge v="indicative" label="Live listings" /> : null}</div>{children}</div>;
}
