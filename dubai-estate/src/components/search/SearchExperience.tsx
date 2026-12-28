"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { LayoutGrid, List as ListIcon, Map as MapIcon, Columns2, Bell, Sparkles } from "lucide-react";
import { FilterBar, type FilterOptions } from "./FilterBar";
import { PropertyCard } from "../PropertyCard";
import type { ListingFeature } from "../map/MapCanvas";
import { DataBadge } from "../ui/DataBadge";
import { useClientState } from "../layout/ClientState";
import { filtersToQuery, type Filters } from "@/lib/search";
import type { CardDTO } from "@/lib/dto";
import { fmtAED, fmtPct, cn } from "@/lib/format";

const MapCanvas = dynamic(() => import("../map/MapCanvas").then((m) => m.MapCanvas), { ssr: false });

type View = "grid" | "list" | "map" | "split";
interface Result { total: number; page: number; pageSize: number; items: CardDTO[]; stats: { avgSalePsf?: number; avgAnnualRent?: number; estGrossYield?: number } }

export function SearchExperience({ basePath, mode, initial, options, title, explanation }: { basePath: string; mode: "sale" | "rent" | "any"; initial: Filters; options: FilterOptions; title: string; explanation?: string[] }) {
  const [filters, setFilters] = useState<Filters>(initial);
  const [view, setView] = useState<View>("grid");
  const [res, setRes] = useState<Result | null>(null);
  const [mapItems, setMapItems] = useState<ListingFeature[]>([]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [bounds, setBounds] = useState<[number, number, number, number] | null>(null);
  const [inView, setInView] = useState(false);
  const { loggedIn, toast } = useClientState();
  const first = useRef(true);

  const effective = useMemo<Filters>(() => ({ ...filters, transaction: mode === "any" ? filters.transaction : mode }), [filters, mode]);
  const qs = filtersToQuery(effective);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(`/api/properties?${qs}&pageSize=${view === "map" || view === "split" ? 200 : 24}`, { signal: ctl.signal }).then((r) => r.json()).then(setRes).catch(() => {});
    fetch(`/api/map?${qs}`, { signal: ctl.signal }).then((r) => r.json()).then((d) => setMapItems(d.listings.features)).catch(() => {});
    const urlQs = filtersToQuery({ ...filters, transaction: mode === "any" ? filters.transaction : undefined });
    if (!first.current) window.history.replaceState(null, "", `${basePath}${urlQs ? `?${urlQs}` : ""}`);
    first.current = false;
    return () => ctl.abort();
  }, [qs, view, basePath, filters, mode]);

  const items = useMemo(() => {
    if (!res) return [];
    if (!inView || !bounds || (view !== "split" && view !== "map")) return res.items;
    const [w, s, e, n] = bounds;
    return res.items.filter((p) => p.location[0] >= w && p.location[0] <= e && p.location[1] >= s && p.location[1] <= n);
  }, [res, inView, bounds, view]);

  async function saveSearch() {
    if (!loggedIn) { toast("Log in to save searches and get price alerts"); window.location.href = `/login?next=${encodeURIComponent(location.pathname + location.search)}`; return; }
    const name = prompt("Name this saved search", title) ?? "";
    if (!name) return;
    const r = await fetch("/api/saved-searches", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, query: Object.fromEntries(new URLSearchParams(qs)) }) });
    toast(r.ok ? "Search saved — alerts will appear in My account" : "Could not save search");
  }

  const page = res?.page ?? 1;
  const pages = res ? Math.ceil(res.total / res.pageSize) : 1;
  const listing = (
    <>
      {items.length ? (
        <div className={cn("grid gap-4", view === "grid" && "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", view === "split" && "sm:grid-cols-2", view === "list" && "grid-cols-1")}>
          {items.map((p) => <PropertyCard key={p.id} p={p} layout={view === "list" ? "list" : "grid"} onHover={setHovered} />)}
        </div>
      ) : res ? (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-ink-400">No properties match these filters. Try widening your budget or area.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-mist" />)}</div>
      )}
      {view !== "split" && view !== "map" && pages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setFilters({ ...filters, page: page - 1 })} className="chip disabled:opacity-40">← Previous</button>
          <span className="text-[13px] text-ink-500">Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setFilters({ ...filters, page: page + 1 })} className="chip disabled:opacity-40">Next →</button>
        </div>
      ) : null}
    </>
  );

  return (
    <div className="container py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="h-display text-[30px] md:text-[36px]">{title}</h1>
          <p className="mt-1 text-[14px] text-ink-500">{res ? `${res.total.toLocaleString()} properties` : "Searching…"}{res?.stats.avgSalePsf && mode !== "rent" ? ` · avg asking ${fmtAED(res.stats.avgSalePsf)}/sq ft` : ""}{res?.stats.avgAnnualRent && mode === "rent" ? ` · avg asking rent ${fmtAED(res.stats.avgAnnualRent)}/yr` : ""}{res?.stats.estGrossYield ? ` · est. gross yield ${fmtPct(res.stats.estGrossYield)}` : ""} <DataBadge v="demo" className="ml-1 align-middle" /></p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Sort" value={filters.sort ?? "relevance"} onChange={(e) => setFilters({ ...filters, sort: e.target.value as Filters["sort"] })} className="chip outline-none">
            <option value="relevance">Sort: Relevance</option><option value="newest">Newest</option><option value="price-asc">Price (low to high)</option><option value="price-desc">Price (high to low)</option><option value="psf-asc">Price per sq ft (low)</option><option value="psf-desc">Price per sq ft (high)</option>{mode !== "rent" ? <option value="yield-desc">Est. yield (area)</option> : null}
          </select>
          <div className="flex rounded-xl border border-line p-0.5" role="group" aria-label="View">
            {([["grid", LayoutGrid, "Grid"], ["list", ListIcon, "List"], ["map", MapIcon, "Map"], ["split", Columns2, "Split"]] as const).map(([v, I, l]) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} title={`${l} view`} className={cn("inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-medium", view === v ? "bg-navy text-white" : "text-ink-500 hover:bg-mist")}><I className="h-4 w-4" /><span className="hidden sm:inline">{l}</span></button>
            ))}
          </div>
          <button onClick={saveSearch} className="chip"><Bell className="h-3.5 w-3.5" />Save search & alerts</button>
        </div>
      </div>
      {explanation?.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-gold-100 bg-gold-50/60 px-4 py-3 text-[13px] text-ink-700">
          <Sparkles className="h-4 w-4 text-gold-600" /><span className="font-semibold">AI search understood:</span>
          {explanation.map((e) => <span key={e} className="rounded-full bg-white px-2.5 py-0.5 text-[12px] ring-1 ring-gold-100">{e}</span>)}
          <span className="text-[12px] text-ink-400">Adjust any filter below.</span>
        </div>
      ) : null}
      <div className="sticky top-16 z-20 -mx-4 mt-5 border-b border-line bg-white/90 px-4 py-3 backdrop-blur md:mx-0 md:rounded-2xl md:border md:px-3">
        <FilterBar value={filters} onChange={setFilters} options={options} mode={mode} />
      </div>
      <div className="mt-6">
        {view === "grid" || view === "list" ? listing : null}
        {view === "map" || view === "split" ? (
          <div className={cn("grid gap-4", view === "split" ? "lg:grid-cols-[1fr_1fr]" : "")}>
            {view === "split" ? <div className="order-2 max-h-[75vh] overflow-y-auto pr-1 scrollbar-thin lg:order-1">{listing}</div> : null}
            <div className="relative order-1 h-[60vh] overflow-hidden rounded-2xl border border-line lg:order-2 lg:h-[75vh]">
              <MapCanvas className="absolute inset-0" listings={{ type: "FeatureCollection", features: mapItems }} hoveredListingId={hovered} interactiveCommunities={false} onListingClick={(id) => (window.location.href = `/dubai/property/${id}`)} onBoundsChange={setBounds} />
              <label className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-[12.5px] font-medium shadow">
                <input type="checkbox" checked={inView} onChange={(e) => setInView(e.target.checked)} /> Only show listings in map area
              </label>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
