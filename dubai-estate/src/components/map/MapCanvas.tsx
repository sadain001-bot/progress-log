"use client";
/**
 * Real geographical map of Dubai (MapLibre GL + OpenStreetMap vector tiles).
 * Community boundaries: GeoJSON fill/line layers with feature-state highlight.
 * Buildings: HTML markers. Listings: supercluster-clustered HTML price pills. POIs: HTML markers.
 * Zoom rules: <11.3 community labels only · ≥11.3 listing clusters · ≥13.5 (or a selected
 * community) building markers · with a community selected, listings appear from 14.5.
 * Basemap style via NEXT_PUBLIC_MAP_STYLE_URL (default: OpenFreeMap Positron, no key).
 */
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { Map as MLMap, StyleSpecification, GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Supercluster from "supercluster";

export type LngLat = [number, number];
export interface CommunityFeature { type: "Feature"; id: string; properties: { id: string; slug: string; name: string; listings: number; salePsf: number | null; avgRent: number | null; yield: number | null }; geometry: { type: "Polygon"; coordinates: LngLat[][] } }
export interface BuildingFeature { type: "Feature"; id: string; properties: { id: string; slug: string; name: string; communityId: string; matches: number; completion: string; buildingType: string }; geometry: { type: "Point"; coordinates: LngLat } }
export interface ListingFeature { type: "Feature"; id: string; properties: { id: string; price: number; tx: "sale" | "rent"; beds: number; type: string; buildingId: string | null; communityId: string }; geometry: { type: "Point"; coordinates: LngLat } }
export interface PoiMarker { id: string; name: string; category: string; location: LngLat }

const DUBAI_CENTER: LngLat = [55.25, 25.06];
const STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/positron";
const FALLBACK_STYLE: StyleSpecification = { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#EEF1F4" } }] };
const compact = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}M` : `${Math.round(v / 1000)}K`);
const POI_EMOJI: Record<string, string> = { school: "🎓", hospital: "🏥", clinic: "⚕️", mall: "🛍️", supermarket: "🛒", restaurant: "🍽️", metro: "🚇", bus: "🚌", airport: "✈️", park: "🌳", beach: "🏖️", landmark: "📍" };
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface MapCanvasProps {
  communities?: { type: "FeatureCollection"; features: CommunityFeature[] };
  buildings?: { type: "FeatureCollection"; features: BuildingFeature[] };
  listings?: { type: "FeatureCollection"; features: ListingFeature[] };
  pois?: PoiMarker[];
  selectedCommunityId?: string | null;
  selectedBuildingId?: string | null;
  hoveredListingId?: string | null;
  onCommunityClick?: (f: CommunityFeature["properties"]) => void;
  onBuildingClick?: (f: BuildingFeature["properties"]) => void;
  onListingClick?: (id: string) => void;
  onBoundsChange?: (b: [number, number, number, number]) => void;
  fit?: { bounds?: [LngLat, LngLat]; center?: LngLat; zoom?: number; key: string } | null;
  initialCenter?: LngLat;
  initialZoom?: number;
  className?: string;
  showBuildingLabels?: boolean;
  interactiveCommunities?: boolean;
}

export function MapCanvas(props: MapCanvasProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [zoomBand, setZoomBand] = useState(0);
  const [basemapNote, setBasemapNote] = useState<string | null>(null);
  const markers = useRef<{ buildings: maplibregl.Marker[]; listings: maplibregl.Marker[]; labels: maplibregl.Marker[]; pois: maplibregl.Marker[] }>({ buildings: [], listings: [], labels: [], pois: [] });
  const cbs = useRef(props);
  cbs.current = props;
  const cluster = useRef<Supercluster | null>(null);
  const hoveredCommunity = useRef<string | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    let cancelled = false;
    (async () => {
      let style: string | StyleSpecification = STYLE_URL;
      try {
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 6000);
        const r = await fetch(STYLE_URL, { signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) throw new Error();
        style = (await r.json()) as StyleSpecification;
      } catch {
        style = FALLBACK_STYLE;
        setBasemapNote("Base map tiles could not be loaded (network). Community outlines, buildings and listings are still shown at their real coordinates.");
      }
      if (cancelled || !el.current) return;
      const m = new maplibregl.Map({
        container: el.current, style,
        center: props.initialCenter ?? DUBAI_CENTER, zoom: props.initialZoom ?? 10,
        maxBounds: [[54.6, 24.5], [56.0, 25.6]],
        attributionControl: { compact: true, customAttribution: "© OpenStreetMap contributors" },
      });
      map.current = m;
      m.addControl(new maplibregl.NavigationControl({ showCompass: true }), "top-right");
      m.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
      m.addControl(new maplibregl.GeolocateControl({ trackUserLocation: false }), "top-right");
      m.on("load", () => {
        m.addSource("communities", { type: "geojson", data: { type: "FeatureCollection", features: [] }, promoteId: "id" });
        m.addLayer({ id: "community-fill", type: "fill", source: "communities", paint: {
          "fill-color": ["case", ["boolean", ["feature-state", "selected"], false], "#1D4E89", "#0B2545"],
          "fill-opacity": ["case", ["boolean", ["feature-state", "selected"], false], 0.16, ["boolean", ["feature-state", "hover"], false], 0.12, 0.05],
        } });
        m.addLayer({ id: "community-line", type: "line", source: "communities", paint: {
          "line-color": ["case", ["boolean", ["feature-state", "selected"], false], "#B08D57", "#1D4E89"],
          "line-width": ["case", ["boolean", ["feature-state", "selected"], false], 3, 1.2],
          "line-dasharray": [2, 1.5], "line-opacity": 0.85,
        } });
        m.on("mousemove", "community-fill", (e: maplibregl.MapLayerMouseEvent) => {
          if (cbs.current.interactiveCommunities === false) return;
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (hoveredCommunity.current && hoveredCommunity.current !== id) m.setFeatureState({ source: "communities", id: hoveredCommunity.current }, { hover: false });
          if (id) { hoveredCommunity.current = id; m.setFeatureState({ source: "communities", id }, { hover: true }); }
          m.getCanvas().style.cursor = "pointer";
        });
        m.on("mouseleave", "community-fill", () => {
          if (hoveredCommunity.current) m.setFeatureState({ source: "communities", id: hoveredCommunity.current }, { hover: false });
          hoveredCommunity.current = null;
          m.getCanvas().style.cursor = "";
        });
        m.on("click", "community-fill", (e: maplibregl.MapLayerMouseEvent) => {
          if (cbs.current.interactiveCommunities === false) return;
          const f = e.features?.[0];
          if (f) cbs.current.onCommunityClick?.(f.properties as CommunityFeature["properties"]);
        });
        const emit = () => {
          const b = m.getBounds();
          cbs.current.onBoundsChange?.([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
          renderListings();
          renderLabels();
          const z = m.getZoom();
          setZoomBand(z >= 14.5 ? 3 : z >= 13.5 ? 2 : z >= 11.3 ? 1 : 0);
        };
        m.on("moveend", emit);
        setReady(true);
        emit();
      });
    })();
    return () => { cancelled = true; map.current?.remove(); map.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    (m.getSource("communities") as GeoJSONSource).setData((props.communities ?? { type: "FeatureCollection", features: [] }) as GeoJSON.FeatureCollection);
    renderLabels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, props.communities]);

  const prevSel = useRef<string | null>(null);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    if (prevSel.current) m.setFeatureState({ source: "communities", id: prevSel.current }, { selected: false });
    if (props.selectedCommunityId) m.setFeatureState({ source: "communities", id: props.selectedCommunityId }, { selected: true });
    prevSel.current = props.selectedCommunityId ?? null;
    renderLabels();
    renderListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, props.selectedCommunityId, props.communities]);

  function renderLabels() {
    const m = map.current;
    if (!m) return;
    markers.current.labels.forEach((mk) => mk.remove());
    markers.current.labels = [];
    const z = m.getZoom();
    if (z >= 13.2 || !cbs.current.communities) return;
    for (const f of cbs.current.communities.features) {
      const ring = f.geometry.coordinates[0];
      const c: LngLat = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
      const div = document.createElement("button");
      const sel = cbs.current.selectedCommunityId === f.properties.id;
      div.className = `pointer-events-auto whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold shadow-sm transition ${sel ? "bg-gold text-white" : "bg-white/95 text-navy hover:bg-navy hover:text-white"}`;
      const shortName = f.properties.name.replace("Jumeirah Village Circle", "JVC").replace("Jumeirah Lake Towers", "JLT");
      div.textContent = z < 11.3 && !sel ? `${shortName} · ${f.properties.listings}` : `${f.properties.name}${f.properties.salePsf ? ` · ${Math.round(f.properties.salePsf).toLocaleString()}/ft²` : ""}`;
      div.setAttribute("aria-label", `Select ${f.properties.name}`);
      div.onclick = (ev) => { ev.stopPropagation(); cbs.current.onCommunityClick?.(f.properties); };
      markers.current.labels.push(new maplibregl.Marker({ element: div }).setLngLat(c).addTo(m));
    }
  }

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    markers.current.buildings.forEach((mk) => mk.remove());
    markers.current.buildings = [];
    const showAll = zoomBand >= 2 || !!props.selectedCommunityId || props.interactiveCommunities === false;
    if (!showAll) return;
    for (const f of props.buildings?.features ?? []) {
      const sel = props.selectedBuildingId === f.properties.id;
      const dim = f.properties.matches === 0;
      const wrap = document.createElement("button");
      wrap.className = "group pointer-events-auto flex items-center gap-1";
      wrap.setAttribute("aria-label", `Building ${f.properties.name}`);
      wrap.innerHTML = `<span class="grid h-7 w-7 place-items-center rounded-lg border-2 ${sel ? "scale-125 border-white bg-gold" : dim ? "border-white bg-ink-300" : "border-white bg-navy"} text-white shadow-md transition group-hover:scale-110"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/></svg></span>${props.showBuildingLabels !== false ? `<span class="${sel || zoomBand >= 2 || props.selectedCommunityId ? "" : "hidden group-hover:inline"} rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold text-ink shadow">${escapeHtml(f.properties.name)}${f.properties.matches ? ` · ${f.properties.matches}` : ""}</span>` : ""}`;
      wrap.style.zIndex = sel ? "6" : "4";
      wrap.onclick = (ev) => { ev.stopPropagation(); cbs.current.onBuildingClick?.(f.properties); };
      markers.current.buildings.push(new maplibregl.Marker({ element: wrap, anchor: "left", offset: [-14, 0] }).setLngLat(f.geometry.coordinates).addTo(m));
    }
  }, [ready, props.buildings, props.selectedBuildingId, props.showBuildingLabels, props.selectedCommunityId, zoomBand, props.interactiveCommunities]);

  useEffect(() => {
    const sc = new Supercluster({ radius: 56, maxZoom: 16 });
    sc.load((props.listings?.features ?? []) as unknown as Supercluster.PointFeature<ListingFeature["properties"]>[]);
    cluster.current = sc;
    renderListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, props.listings]);

  useEffect(() => {
    for (const mk of markers.current.listings) {
      const node = mk.getElement();
      const hit = !!props.hoveredListingId && (node.dataset.ids ?? "").split(",").includes(props.hoveredListingId);
      node.classList.toggle("ring-4", hit);
      node.classList.toggle("ring-gold", hit);
      node.style.zIndex = hit ? "10" : "";
    }
  }, [props.hoveredListingId]);

  function renderListings() {
    const m = map.current;
    const sc = cluster.current;
    if (!m || !sc) return;
    markers.current.listings.forEach((mk) => mk.remove());
    markers.current.listings = [];
    if (cbs.current.interactiveCommunities !== false && cbs.current.communities) {
      const zz = m.getZoom();
      if (cbs.current.selectedCommunityId ? zz < 14.5 : zz < 11.3) return;
    }
    const b = m.getBounds();
    const items = sc.getClusters([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], Math.round(m.getZoom()));
    for (const it of items) {
      const node = document.createElement("button");
      const coords = it.geometry.coordinates as LngLat;
      const props2 = it.properties as { cluster?: boolean; cluster_id?: number; point_count?: number };
      if (props2.cluster) {
        const cid = props2.cluster_id!;
        const count = props2.point_count!;
        const size = count > 50 ? 46 : count > 15 ? 38 : 32;
        node.className = "pointer-events-auto grid place-items-center rounded-full border-[3px] border-white bg-navy-500/90 text-[12px] font-bold text-white shadow-lg transition hover:scale-110";
        node.style.width = `${size}px`; node.style.height = `${size}px`;
        node.textContent = String(count);
        node.setAttribute("aria-label", `${count} listings — zoom in`);
        try { node.dataset.ids = sc.getLeaves(cid, 200).map((l) => (l.properties as ListingFeature["properties"]).id).join(","); } catch { /* noop */ }
        node.onclick = (ev) => { ev.stopPropagation(); m.easeTo({ center: coords, zoom: Math.min(sc.getClusterExpansionZoom(cid), 17) }); };
      } else {
        const p = it.properties as ListingFeature["properties"];
        node.className = `pointer-events-auto whitespace-nowrap rounded-full border px-2 py-0.5 text-[11.5px] font-bold shadow-md transition hover:scale-110 ${p.tx === "sale" ? "border-navy bg-white text-navy" : "border-emerald-700 bg-white text-emerald-700"}`;
        node.textContent = `${compact(p.price)}${p.tx === "rent" ? "/yr" : ""}`;
        node.dataset.ids = p.id;
        node.setAttribute("aria-label", `Listing ${p.id}`);
        node.onclick = (ev) => { ev.stopPropagation(); cbs.current.onListingClick?.(p.id); };
      }
      markers.current.listings.push(new maplibregl.Marker({ element: node }).setLngLat(coords).addTo(m));
    }
  }

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    markers.current.pois.forEach((mk) => mk.remove());
    markers.current.pois = [];
    for (const p of props.pois ?? []) {
      const node = document.createElement("div");
      node.className = "grid h-6 w-6 place-items-center rounded-full border border-white bg-white text-[12px] shadow";
      node.textContent = POI_EMOJI[p.category] ?? "📍";
      node.title = `${p.name} (${p.category})`;
      markers.current.pois.push(new maplibregl.Marker({ element: node }).setLngLat(p.location).addTo(m));
    }
  }, [ready, props.pois]);

  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !props.fit) return;
    if (props.fit.bounds) m.fitBounds(props.fit.bounds, { padding: 60, duration: 900, maxZoom: 15.5 });
    else if (props.fit.center) m.flyTo({ center: props.fit.center, zoom: props.fit.zoom ?? 15, duration: 900 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, props.fit?.key]);

  return (
    <div className={props.className ?? "relative h-full w-full"}>
      {/* explicit h-full/w-full: maplibre's CSS forces position:relative on this element */}
      <div ref={el} className="absolute inset-0 h-full w-full" data-testid="map" />
      {!ready ? <div className="absolute inset-0 grid place-items-center bg-mist text-[13px] text-ink-400">Loading Dubai map…</div> : null}
      {basemapNote ? <div className="absolute bottom-8 left-1/2 z-10 max-w-md -translate-x-1/2 rounded-xl bg-white/95 px-3 py-2 text-center text-[11.5px] text-ink-500 shadow">{basemapNote}</div> : null}
    </div>
  );
}
