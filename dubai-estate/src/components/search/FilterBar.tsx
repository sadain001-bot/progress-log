"use client";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Filters } from "@/lib/search";
import type { PropertyType } from "@/lib/types";
import { cn } from "@/lib/format";

export interface FilterOptions {
  communities: { slug: string; name: string }[];
  buildings: { slug: string; name: string; communitySlug: string }[];
  developers: { slug: string; name: string }[];
}

const SALE_PRICES = [500_000, 750_000, 1_000_000, 1_300_000, 1_500_000, 2_000_000, 3_000_000, 5_000_000, 10_000_000, 20_000_000];
const RENT_PRICES = [30_000, 50_000, 75_000, 100_000, 150_000, 200_000, 300_000, 500_000];
const RENT_PRICES_MONTHLY = [3_000, 5_000, 7_500, 10_000, 15_000, 25_000, 40_000];
const TYPES: { v: PropertyType; l: string }[] = [{ v: "apartment", l: "Apartment" }, { v: "villa", l: "Villa" }, { v: "townhouse", l: "Townhouse" }, { v: "penthouse", l: "Penthouse" }, { v: "commercial", l: "Commercial" }];
const BEDS = [{ v: 0, l: "Studio" }, { v: 1, l: "1" }, { v: 2, l: "2" }, { v: 3, l: "3" }, { v: 4, l: "4+" }];
const fmt = (v: number) => (v >= 1_000_000 ? `${v / 1_000_000}M` : `${v / 1000}K`);

export function FilterBar({ value, onChange, options, mode = "any", compact = false }: { value: Filters; onChange: (f: Filters) => void; options: FilterOptions; mode?: "any" | "sale" | "rent"; compact?: boolean }) {
  const [more, setMore] = useState(false);
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch, page: 1 });
  const tx = mode === "any" ? value.transaction : mode;
  const prices = tx === "rent" ? (value.rentPeriod === "monthly" ? RENT_PRICES_MONTHLY : RENT_PRICES) : SALE_PRICES;
  const toggleType = (t: PropertyType) => { const cur = value.types ?? []; set({ types: cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t] }); };
  const toggleBed = (b: number) => { const cur = value.beds ?? []; set({ beds: cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b] }); };
  const buildings = options.buildings.filter((b) => !value.community || b.communitySlug === value.community);
  const activeCount = [value.types?.length, value.beds?.length, value.minPrice, value.maxPrice, value.completion, value.community, value.building, value.developer, value.minSize, value.maxSize, value.furnishing, value.moveIn, value.q].filter(Boolean).length;
  const typeChips = TYPES.map((t) => <button key={t.v} onClick={() => toggleType(t.v)} aria-pressed={value.types?.includes(t.v) ?? false} className={cn("chip", value.types?.includes(t.v) && "chip-active")}>{t.l}</button>);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {mode === "any" ? (
          <div className="flex rounded-full border border-line bg-white p-0.5">
            {([[undefined, "All"], ["sale", "Buy"], ["rent", "Rent"]] as const).map(([v, l]) => (
              <button key={l} onClick={() => set({ transaction: v, minPrice: undefined, maxPrice: undefined })} className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-semibold", value.transaction === v ? "bg-navy text-white" : "text-ink-500")} aria-pressed={value.transaction === v}>{l}</button>
            ))}
          </div>
        ) : null}
        <select aria-label="Area" value={value.community ?? ""} onChange={(e) => set({ community: e.target.value || undefined, building: undefined })} className="chip pr-2 outline-none">
          <option value="">All areas</option>
          {options.communities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <div className="flex items-center gap-1">
          <select aria-label="Minimum price" value={value.minPrice ?? ""} onChange={(e) => set({ minPrice: e.target.value ? Number(e.target.value) : undefined })} className="chip outline-none"><option value="">Min price</option>{prices.map((p) => <option key={p} value={p}>AED {fmt(p)}</option>)}</select>
          <select aria-label="Maximum price" value={value.maxPrice ?? ""} onChange={(e) => set({ maxPrice: e.target.value ? Number(e.target.value) : undefined })} className="chip outline-none"><option value="">Max price</option>{prices.map((p) => <option key={p} value={p}>AED {fmt(p)}</option>)}</select>
        </div>
        <div className="flex items-center gap-1" role="group" aria-label="Bedrooms">
          {BEDS.map((b) => <button key={b.v} onClick={() => toggleBed(b.v)} aria-pressed={value.beds?.includes(b.v) ?? false} className={cn("chip h-9 px-3", value.beds?.includes(b.v) && "chip-active")}>{b.l}</button>)}
        </div>
        {!compact ? typeChips : null}
        <button onClick={() => setMore((m) => !m)} className={cn("chip", more && "border-ink-300")} aria-expanded={more}>
          <SlidersHorizontal className="h-3.5 w-3.5" /> More filters{activeCount ? <span className="ml-1 rounded-full bg-navy px-1.5 text-[10.5px] text-white">{activeCount}</span> : null}
        </button>
        {activeCount ? <button onClick={() => onChange({ transaction: mode === "any" ? value.transaction : undefined, sort: value.sort })} className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-400 hover:text-ink"><X className="h-3.5 w-3.5" />Clear</button> : null}
      </div>
      {more ? (
        <div className="grid animate-fade-up gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          {compact ? <div className="sm:col-span-2 lg:col-span-4"><div className="label">Property type</div><div className="flex flex-wrap gap-1.5">{typeChips}</div></div> : null}
          <label><span className="label">Completion</span><select className="input" value={value.completion ?? ""} onChange={(e) => set({ completion: (e.target.value || undefined) as Filters["completion"] })}><option value="">Ready & off-plan</option><option value="ready">Ready</option><option value="off-plan">Off-plan</option></select></label>
          <label><span className="label">Building</span><select className="input" value={value.building ?? ""} onChange={(e) => set({ building: e.target.value || undefined })}><option value="">Any building</option>{buildings.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select></label>
          <label><span className="label">Developer</span><select className="input" value={value.developer ?? ""} onChange={(e) => set({ developer: e.target.value || undefined })}><option value="">Any developer</option>{options.developers.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select></label>
          <label><span className="label">Furnishing</span><select className="input" value={value.furnishing ?? ""} onChange={(e) => set({ furnishing: (e.target.value || undefined) as Filters["furnishing"] })}><option value="">Any</option><option value="furnished">Furnished</option><option value="semi-furnished">Semi-furnished</option><option value="unfurnished">Unfurnished</option></select></label>
          <label><span className="label">Min size (sq ft)</span><input className="input" inputMode="numeric" value={value.minSize ?? ""} onChange={(e) => set({ minSize: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : undefined })} placeholder="e.g. 700" /></label>
          <label><span className="label">Max size (sq ft)</span><input className="input" inputMode="numeric" value={value.maxSize ?? ""} onChange={(e) => set({ maxSize: e.target.value ? Number(e.target.value.replace(/\D/g, "")) : undefined })} placeholder="e.g. 2,000" /></label>
          {tx === "rent" ? (
            <>
              <label><span className="label">Rent shown as</span><select className="input" value={value.rentPeriod ?? "annual"} onChange={(e) => set({ rentPeriod: e.target.value === "monthly" ? "monthly" : undefined, minPrice: undefined, maxPrice: undefined })}><option value="annual">Annual budget</option><option value="monthly">Monthly budget</option></select></label>
              <label><span className="label">Move-in by</span><input type="date" className="input" value={value.moveIn ?? ""} onChange={(e) => set({ moveIn: e.target.value || undefined })} /></label>
            </>
          ) : (
            <label><span className="label">Min est. gross yield (area)</span><select className="input" value={value.minYield ?? ""} onChange={(e) => set({ minYield: e.target.value ? Number(e.target.value) : undefined })}><option value="">Any</option>{[5, 6, 6.5, 7, 7.5].map((y) => <option key={y} value={y}>≥ {y}%</option>)}</select></label>
          )}
          <label className="sm:col-span-2"><span className="label">Keyword</span><input className="input" value={value.q ?? ""} onChange={(e) => set({ q: e.target.value || undefined })} placeholder="Building, view, feature, property ID…" /></label>
        </div>
      ) : null}
    </div>
  );
}
