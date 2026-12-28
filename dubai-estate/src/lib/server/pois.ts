/**
 * Nearby facilities. Primary: OpenStreetMap via Overpass API (ODbL, attribution required;
 * use a self-hosted/commercial instance in production via OVERPASS_URL).
 * Fallback: curated well-known places. Cached 24h per ~100 m cell.
 */
import type { LngLat, POI, POICategory } from "../types";
import { CURATED_POIS } from "../data/developers";
import { distanceKm } from "../data/geo";

export interface PoiResult { source: "osm" | "curated-demo"; items: (POI & { distanceKm: number })[]; note: string }
const cache = new Map<string, { at: number; data: PoiResult }>();

const QUERY_TAGS = ['nwr["amenity"="school"]', 'nwr["amenity"="hospital"]', 'nwr["amenity"~"clinic|doctors"]', 'nwr["shop"="mall"]', 'nwr["shop"="supermarket"]', 'nwr["amenity"~"restaurant|cafe"]', 'nwr["railway"="station"]', 'node["highway"="bus_stop"]', 'nwr["leisure"="park"]', 'nwr["natural"="beach"]'];

function classify(t: Record<string, string>): POICategory | null {
  if (t.amenity === "school") return "school";
  if (t.amenity === "hospital") return "hospital";
  if (t.amenity === "clinic" || t.amenity === "doctors") return "clinic";
  if (t.shop === "mall") return "mall";
  if (t.shop === "supermarket") return "supermarket";
  if (t.amenity === "restaurant" || t.amenity === "cafe") return "restaurant";
  if (t.railway === "station") return "metro";
  if (t.highway === "bus_stop") return "bus";
  if (t.leisure === "park") return "park";
  if (t.natural === "beach") return "beach";
  return null;
}

function fallback(center: LngLat, radiusM: number): PoiResult {
  const items = CURATED_POIS.map((p) => ({ ...p, distanceKm: distanceKm(center, p.location) })).filter((p) => p.distanceKm <= Math.max(radiusM / 1000, 6)).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 12);
  return { source: "curated-demo", items, note: "Live OpenStreetMap lookup unavailable — showing curated well-known places (approximate positions)." };
}

export async function nearbyPois(center: LngLat, radiusM = 2500): Promise<PoiResult> {
  const key = `${center[0].toFixed(3)},${center[1].toFixed(3)},${radiusM}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 86_400_000) return hit.data;
  if (process.env.DISABLE_OVERPASS === "true") return fallback(center, radiusM);
  const around = `(around:${radiusM},${center[1]},${center[0]})`;
  const q = `[out:json][timeout:12];(${QUERY_TAGS.map((t) => `${t}${around};`).join("")});out center 400;`;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 9000);
    const res = await fetch(process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: q }), signal: ctl.signal, headers: { "User-Agent": "DubaiRealEstateIntelligence/0.1" } });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`overpass ${res.status}`);
    const json = (await res.json()) as { elements: { id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] };
    const perCat = new Map<POICategory, (POI & { distanceKm: number })[]>();
    for (const el of json.elements) {
      const tags = el.tags ?? {};
      const cat = classify(tags);
      const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
      const name = tags["name:en"] || tags.name;
      if (!cat || lat === undefined || lon === undefined || !name) continue;
      const loc: LngLat = [lon, lat];
      perCat.set(cat, [...(perCat.get(cat) ?? []), { id: `osm-${el.id}`, name, category: cat, location: loc, source: "osm", distanceKm: distanceKm(center, loc) }]);
    }
    const items = [...perCat.values()].flatMap((arr) => arr.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4));
    if (!items.length) return fallback(center, radiusM);
    const data: PoiResult = { source: "osm", items: items.sort((a, b) => a.distanceKm - b.distanceKm), note: "Live data © OpenStreetMap contributors (ODbL). Distances are straight-line." };
    cache.set(key, { at: Date.now(), data });
    return data;
  } catch {
    const data = fallback(center, radiusM);
    cache.set(key, { at: Date.now() - 86_400_000 + 600_000, data }); // retry live in 10 min
    return data;
  }
}
