"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, ChevronRight, MapPin, Layers, List, Map as MapIcon, X, ExternalLink, Train } from "lucide-react";
import { MapCanvas, type CommunityFeature, type BuildingFeature, type ListingFeature, type LngLat, type PoiMarker } from "./MapCanvas";
import { FilterBar, type FilterOptions } from "../search/FilterBar";
import { PropertyCard } from "../PropertyCard";
import { SmartImage } from "../ui/SmartImage";
import { DataBadge } from "../ui/DataBadge";
import { NearbyList } from "../NearbyList";
import { filtersToQuery, type Filters } from "@/lib/search";
import type { CardDTO } from "@/lib/dto";
import type { AskingStats } from "@/lib/stats";
import { fmtAED, fmtNum, fmtPct, titleCase, cn, bedsLabel } from "@/lib/format";

interface MapData { communities: { type: "FeatureCollection"; features: CommunityFeature[] }; buildings: { type: "FeatureCollection"; features: BuildingFeature[] }; listings: { type: "FeatureCollection"; features: ListingFeature[] }; total: number }
interface CommunityPanel {
  kind: "community";
  community: { id: string; slug: string; name: string; tagline: string; boundary: LngLat[]; center: LngLat; image: string; transport: string[] };
  stats: AskingStats;
  buildings: { id: string; slug: string; name: string; completion: string; type: string; image: string; sale: number; rent: number; salePsf?: number; yield?: number }[];
  listings: CardDTO[];
  matches: number;
}
interface BuildingPanel {
  kind: "building";
  building: { id: string; slug: string; name: string; location: LngLat; buildingType: string; completionStatus: string; completionYear?: number; floors?: number; unitsTotal?: number; images: string[]; communityName: string; communitySlug: string; developerName?: string; developerSlug?: string; serviceChargePerSqft?: number; isDemo: boolean };
  stats: AskingStats;
  listings: CardDTO[];
  matches: number;
}

function bboxOf(ring: LngLat[]): [LngLat, LngLat] {
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  return [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
}

export function MapExplorer({ options, initial }: { options: FilterOptions; initial: { filters: Filters; area?: string; building?: string } }) {
  const [filters, setFilters] = useState<Filters>(initial.filters);
  const [data, setData] = useState<MapData | null>(null);
  const [area, setArea] = useState<string | undefined>(initial.area);
  const [building, setBuilding] = useState<string | undefined>(initial.building);
  const [panel, setPanel] = useState<CommunityPanel | BuildingPanel | null>(null);
  const [cityCards, setCityCards] = useState<CardDTO[]>([]);
  const [fit, setFit] = useState<{ bounds?: [LngLat, LngLat]; center?: LngLat; zoom?: number; key: string } | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [preview, setPreview] = useState<CardDTO | null>(null);
  const [pois, setPois] = useState<PoiMarker[]>([]);
  const [mobileView, setMobileView] = useState<"map" | "list">("map");

  const qs = useMemo(() => filtersToQuery({ ...filters, page: undefined, pageSize: undefined }), [filters]);

  useEffect(() => {
    const ctl = new AbortController();
    fetch(`/api/map?${qs}`, { signal: ctl.signal }).then((r) => r.json()).then(setData).catch(() => {});
    if (!area && !building) fetch(`/api/properties?${qs}&pageSize=30&sort=${filters.sort ?? "newest"}`, { signal: ctl.signal }).then((r) => r.json()).then((d) => setCityCards(d.items)).catch(() => {});
    return () => ctl.abort();
  }, [qs, area, building, filters.sort]);

  useEffect(() => {
    if (!area && !building) { setPanel(null); return; }
    const ctl = new AbortController();
    const q = building ? `building=${encodeURIComponent(building)}` : `community=${encodeURIComponent(area!)}`;
    const extra = qs.replace(/(^|&)(community|building)=[^&]*/g, "");
    fetch(`/api/explore?${q}&${extra}`, { signal: ctl.signal }).then((r) => r.json()).then(setPanel).catch(() => {});
    return () => ctl.abort();
  }, [area, building, qs]);

  const panelKey = panel ? (panel.kind === "community" ? `c-${panel.community.slug}` : `b-${panel.building.slug}`) : null;
  useEffect(() => {
    if (!panel) return;
    if (panel.kind === "community") setFit({ bounds: bboxOf(panel.community.boundary), key: panelKey! });
    else setFit({ center: panel.building.location, zoom: 15.2, key: panelKey! });
  }, [panelKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (panel?.kind !== "building") { setPois([]); return; }
    const [lng, lat] = panel.building.location;
    fetch(`/api/pois?lat=${lat}&lng=${lng}&r=2500`).then((r) => r.json()).then((d) => setPois(d.items ?? [])).catch(() => setPois([]));
  }, [panel]);

  useEffect(() => {
    const p = new URLSearchParams(qs);
    if (area) p.set("area", area);
    if (building) p.set("building_sel", building);
    window.history.replaceState(null, "", `/map${p.toString() ? `?${p}` : ""}`);
  }, [qs, area, building]);

  const selectCommunity = useCallback((slug: string) => { setBuilding(undefined); setArea(slug); setPreview(null); setMobileView("list"); }, []);
  const selectBuilding = useCallback((slug: string) => { setBuilding(slug); setPreview(null); setMobileView("list"); }, []);
  const back = () => {
    if (building) { setBuilding(undefined); if (!area && panel?.kind === "building") setArea(panel.building.communitySlug); }
    else { setArea(undefined); setFit({ center: [55.25, 25.06], zoom: 10, key: `city-${Date.now()}` }); }
  };
  const onListingClick = async (id: string) => {
    const r = await fetch(`/api/properties?q=${encodeURIComponent(id)}&pageSize=1`).then((x) => x.json());
    setPreview(r.items?.[0] ?? null);
  };

  const selectedCommunityId = panel?.kind === "community" ? panel.community.id : data?.communities.features.find((f) => f.properties.slug === (panel?.kind === "building" ? panel.building.communitySlug : area))?.id;
  const visibleBuildings = useMemo(() => {
    if (!data) return undefined;
    if (!selectedCommunityId) return { ...data.buildings, features: data.buildings.features.filter((b) => b.properties.matches > 0) };
    return { ...data.buildings, features: data.buildings.features.filter((b) => b.properties.communityId === selectedCommunityId) };
  }, [data, selectedCommunityId]);

  return (
    <div className="relative flex h-[calc(100dvh-92px)] flex-col md:flex-row">
      <aside className={cn("z-10 flex w-full flex-col border-r border-line bg-white md:w-[440px] md:shrink-0", mobileView === "map" ? "hidden md:flex" : "flex h-full")}>
        <div className="border-b border-line p-3"><FilterBar value={filters} onChange={setFilters} options={options} compact /></div>
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {!panel ? (
            <div className="p-4">
              <div className="flex items-center justify-between"><h1 className="h-display text-[22px]">Explore Dubai</h1><span className="text-[12.5px] text-ink-400">{data ? `${data.total} matching listings` : "Loading…"}</span></div>
              <p className="mt-1 text-[13.5px] text-ink-500">Select a community on the map — or from the list — to see its buildings, prices and listings.</p>
              <div className="mt-4 divide-y divide-line rounded-2xl border border-line">
                {(data?.communities.features ?? []).slice().sort((a, b) => b.properties.listings - a.properties.listings).map((c) => (
                  <button key={c.id} onClick={() => selectCommunity(c.properties.slug)} className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-mist">
                    <MapPin className="h-4 w-4 text-gold-600" />
                    <div className="flex-1">
                      <div className="text-[14px] font-medium">{c.properties.name}</div>
                      <div className="text-[11.5px] text-ink-400">{c.properties.salePsf ? `AED ${fmtNum(c.properties.salePsf)}/sq ft` : "—"} · {c.properties.yield ? `${c.properties.yield.toFixed(1)}% est. yield` : "yield n/a"}</div>
                    </div>
                    <span className="text-[12px] text-ink-400">{c.properties.listings}</span>
                    <ChevronRight className="h-4 w-4 text-ink-300" />
                  </button>
                ))}
              </div>
              <div className="mb-2 mt-6 text-[12px] font-semibold uppercase tracking-wider text-ink-400">Latest matching listings</div>
              <div className="grid gap-3">{cityCards.map((p) => <PropertyCard key={p.id} p={p} onHover={setHovered} />)}</div>
            </div>
          ) : panel.kind === "community" ? (
            <div className="animate-fade-up">
              <div className="relative">
                <SmartImage src={panel.community.image} alt={panel.community.name} className="h-36 w-full" w={900} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <button onClick={back} className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-semibold"><ArrowLeft className="h-3.5 w-3.5" />All areas</button>
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <h2 className="font-display text-[24px] font-semibold leading-tight">{panel.community.name}</h2>
                  <p className="text-[12.5px] text-white/80">{panel.community.tagline}</p>
                </div>
              </div>
              <div className="space-y-5 p-4">
                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-ink-400"><DataBadge v="estimated" label="Approx. boundary" /> Outline is approximate until official GeoJSON is imported.</div>
                <StatsGrid st={panel.stats} />
                <Link href={`/dubai/areas/${panel.community.slug}`} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-[13.5px] font-semibold text-navy hover:bg-mist">Open full area intelligence page <ExternalLink className="h-4 w-4" /></Link>
                <div>
                  <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-400">Buildings & developments ({panel.buildings.length})</div>
                  <div className="grid gap-2">
                    {panel.buildings.map((b) => (
                      <button key={b.id} onClick={() => selectBuilding(b.slug)} className="flex items-center gap-3 rounded-xl border border-line p-2 text-left transition hover:border-navy-100 hover:bg-navy-50/40">
                        <SmartImage src={b.image} alt={b.name} className="h-14 w-16 shrink-0 rounded-lg" w={200} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[14px] font-semibold"><span className="truncate">{b.name}</span><DataBadge v="demo" /></div>
                          <div className="text-[11.5px] text-ink-400">{titleCase(b.type)} · {b.completion === "off-plan" ? "Off-plan" : "Ready"}</div>
                          <div className="text-[11.5px] text-ink-500">{b.sale} for sale · {b.rent} for rent{b.salePsf ? ` · AED ${fmtNum(b.salePsf)}/sq ft` : ""}</div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-ink-300" />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-400">Matching listings ({panel.matches})</div>
                  <div className="grid gap-3">{panel.listings.map((p) => <PropertyCard key={p.id} p={p} onHover={setHovered} />)}</div>
                  {!panel.listings.length ? <p className="text-[13px] text-ink-400">No listings match the current filters in this area.</p> : null}
                </div>
              </div>
            </div>
          ) : (
            <div className="animate-fade-up">
              <div className="relative">
                <SmartImage src={panel.building.images[0]} alt={panel.building.name} className="h-44 w-full" w={900} label />
                <button onClick={back} className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-[12.5px] font-semibold"><ArrowLeft className="h-3.5 w-3.5" />{panel.building.communityName}</button>
              </div>
              <div className="space-y-5 p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2"><h2 className="h-display text-[22px]">{panel.building.name}</h2>{panel.building.isDemo ? <DataBadge v="demo" /> : null}</div>
                  <div className="mt-0.5 text-[13px] text-ink-500">{panel.building.communityName}, Dubai · {panel.building.location[1].toFixed(5)}, {panel.building.location[0].toFixed(5)}</div>
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
                  <Info k="Developer" v={panel.building.developerSlug ? <Link className="link" href={`/dubai/developers/${panel.building.developerSlug}`}>{panel.building.developerName}</Link> : "—"} />
                  <Info k="Building type" v={titleCase(panel.building.buildingType)} />
                  <Info k="Status" v={panel.building.completionStatus === "off-plan" ? `Off-plan · handover ${panel.building.completionYear}` : `Completed ${panel.building.completionYear ?? ""}`} />
                  <Info k="Floors" v={panel.building.floors ?? "—"} />
                  <Info k="Units (approx.)" v={panel.building.unitsTotal ?? "—"} />
                  <Info k="Service charge" v={panel.building.serviceChargePerSqft ? `AED ${panel.building.serviceChargePerSqft}/sq ft/yr` : "Not verified"} />
                </dl>
                <p className="text-[11.5px] text-ink-400">Specifications are DEMO values — not verified building data.</p>
                <StatsGrid st={panel.stats} />
                <Link href={`/dubai/buildings/${panel.building.slug}`} className="flex items-center justify-between rounded-xl bg-navy px-4 py-3 text-[13.5px] font-semibold text-white hover:bg-navy-600">Open full building page & analytics <ExternalLink className="h-4 w-4" /></Link>
                <div><div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-400">Nearby facilities</div><NearbyList center={panel.building.location} limit={8} /></div>
                <div>
                  <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-400">Available apartments ({panel.matches})</div>
                  <div className="grid gap-3">{panel.listings.map((p) => <PropertyCard key={p.id} p={p} onHover={setHovered} />)}</div>
                  {!panel.listings.length ? <p className="text-[13px] text-ink-400">No listings in this building match the current filters.</p> : null}
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      <div className={cn("relative min-h-0 flex-1", mobileView === "list" ? "hidden md:block" : "block")}>
        <MapCanvas
          className="absolute inset-0"
          communities={data?.communities}
          buildings={visibleBuildings}
          listings={data?.listings}
          pois={pois}
          selectedCommunityId={selectedCommunityId}
          selectedBuildingId={panel?.kind === "building" ? panel.building.id : null}
          hoveredListingId={hovered}
          onCommunityClick={(c) => selectCommunity(c.slug)}
          onBuildingClick={(b) => selectBuilding(b.slug)}
          onListingClick={onListingClick}
          fit={fit}
        />
        <div className="pointer-events-none absolute left-3 top-3">
          <div className="pointer-events-auto rounded-xl bg-white/95 px-3 py-2 text-[11.5px] text-ink-500 shadow">
            <div className="mb-1 flex items-center gap-1 font-semibold text-ink"><Layers className="h-3.5 w-3.5" />Legend</div>
            <div className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm border border-dashed border-navy-500 bg-navy/10" />Community (approx.)</div>
            <div className="flex items-center gap-1.5"><span className="grid h-3.5 w-3.5 place-items-center rounded bg-navy"><Building2 className="h-2.5 w-2.5 text-white" /></span>Building (DEMO)</div>
            <div className="flex items-center gap-1.5"><span className="rounded-full border border-navy px-1 text-[9px] font-bold text-navy">1.2M</span>For sale · <span className="rounded-full border border-emerald-700 px-1 text-[9px] font-bold text-emerald-700">90K/yr</span>For rent</div>
            {pois.length ? <div className="flex items-center gap-1.5"><Train className="h-3 w-3" />Nearby facilities</div> : null}
          </div>
        </div>
        {preview ? (
          <div className="absolute bottom-4 left-1/2 z-20 w-[min(380px,calc(100%-24px))] -translate-x-1/2 animate-fade-up">
            <div className="relative">
              <button onClick={() => setPreview(null)} className="absolute -right-2 -top-2 z-10 grid h-7 w-7 place-items-center rounded-full bg-ink text-white shadow" aria-label="Close preview"><X className="h-4 w-4" /></button>
              <Link href={`/dubai/property/${preview.id}`} className="card flex overflow-hidden shadow-lift">
                <SmartImage src={preview.image} alt={preview.title} className="h-28 w-32 shrink-0" w={300} />
                <div className="min-w-0 p-3">
                  <div className="font-display text-[17px] font-semibold">{fmtAED(preview.price)}{preview.tx === "rent" ? <span className="text-[12px] font-normal text-ink-400"> /yr</span> : null}</div>
                  <div className="truncate text-[12.5px] text-ink-500">{preview.type === "commercial" ? "Office" : bedsLabel(preview.beds)} · {fmtNum(preview.size)} sq ft · {preview.building}</div>
                  <div className="mt-1 flex items-center gap-2"><DataBadge v="demo" /><span className="text-[12px] font-semibold text-navy">View full listing →</span></div>
                </div>
              </Link>
            </div>
          </div>
        ) : null}
      </div>
      <button onClick={() => setMobileView((v) => (v === "map" ? "list" : "map"))} className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-3 text-[13px] font-semibold text-white shadow-lift md:hidden">
        {mobileView === "map" ? <><List className="h-4 w-4" />List</> : <><MapIcon className="h-4 w-4" />Map</>}
      </button>
    </div>
  );
}

function Info({ k, v }: { k: string; v: React.ReactNode }) {
  return <div><dt className="text-[11.5px] text-ink-400">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>;
}

export function StatsGrid({ st }: { st: AskingStats }) {
  const cells: [string, string][] = [
    ["Avg asking sale price", fmtAED(st.avgSalePrice, { compact: true })],
    ["Avg asking rent / yr", fmtAED(st.avgAnnualRent, { compact: true })],
    ["Avg sale AED / sq ft", st.avgSalePsf ? fmtNum(st.avgSalePsf) : "—"],
    ["Est. gross yield", fmtPct(st.estGrossYield)],
    ["For sale", String(st.saleCount)],
    ["For rent", String(st.rentCount)],
  ];
  return (
    <div>
      <div className="grid grid-cols-3 gap-2">{cells.map(([k, v]) => <div key={k} className="rounded-xl bg-mist px-2.5 py-2"><div className="text-[10.5px] leading-tight text-ink-400">{k}</div><div className="mt-0.5 font-display text-[15px] font-semibold">{v}</div></div>)}</div>
      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-400"><DataBadge v="indicative" label="Asking prices" /> From live platform listings (DEMO data) — not DLD transactions.</p>
    </div>
  );
}
