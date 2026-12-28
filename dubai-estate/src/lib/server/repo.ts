/** Read-side repository: all page/API data access goes through here. */
import { db } from "./store";
import { applyFilters, type Filters, type SearchContext } from "../search";
import { askingStats } from "../stats";
import { toCard } from "../dto";
import type { Building, Community, Property } from "../types";

export function yieldByCommunity(): Record<string, number> {
  const s = db();
  const out: Record<string, number> = {};
  for (const c of s.communities) {
    const st = askingStats(s.properties.filter((p) => p.communityId === c.id));
    if (st.estGrossYield) out[c.slug] = +st.estGrossYield.toFixed(2);
  }
  return out;
}

export function ctx(): SearchContext {
  const s = db();
  return { communities: s.communities, buildings: s.buildings, developers: s.developers, projects: s.projects, yieldByCommunity: yieldByCommunity() };
}

export const published = () => db().properties.filter((p) => p.status === "published");

export function searchProperties(f: Filters) {
  const all = applyFilters(db().properties, f, ctx());
  const pageSize = Math.min(Math.max(f.pageSize ?? 24, 1), 500);
  const page = Math.max(f.page ?? 1, 1);
  return { total: all.length, page, pageSize, items: all.slice((page - 1) * pageSize, page * pageSize), all };
}

export const getCommunity = (slug: string) => db().communities.find((c) => c.slug === slug);
export const getCommunityById = (id: string) => db().communities.find((c) => c.id === id);
export const getBuilding = (slug: string) => db().buildings.find((b) => b.slug === slug);
export const getBuildingById = (id?: string) => (id ? db().buildings.find((b) => b.id === id) : undefined);
export const getDeveloper = (slug: string) => db().developers.find((d) => d.slug === slug);
export const getDeveloperById = (id?: string) => (id ? db().developers.find((d) => d.id === id) : undefined);
export const getProject = (slug: string) => db().projects.find((p) => p.slug === slug);
export const getProjectById = (id?: string) => (id ? db().projects.find((p) => p.id === id) : undefined);
export const getProperty = (id: string) => db().properties.find((p) => p.id === id);
export const getAgent = (id: string) => db().agents.find((a) => a.id === id);
export const getAgency = (id: string) => db().agencies.find((a) => a.id === id);
export const buildingsIn = (communityId: string) => db().buildings.filter((b) => b.communityId === communityId);

export const communityStats = (c: Community) => askingStats(db().properties.filter((p) => p.communityId === c.id));
export const buildingStats = (b: Building) => askingStats(db().properties.filter((p) => p.buildingId === b.id));
export const seriesFor = (scope: "community" | "building" | "city", scopeId: string) => db().marketSeries.find((m) => m.scope === scope && m.scopeId === scopeId);

export const cardOf = (p: Property) => toCard(p, { community: (id) => getCommunityById(id), building: (id) => getBuildingById(id) });

/** Lightweight GeoJSON payload for the map. */
export function mapPayload(f: Filters) {
  const s = db();
  const matched = applyFilters(s.properties, f, ctx());
  const byBuilding = new Map<string, number>();
  for (const p of matched) if (p.buildingId) byBuilding.set(p.buildingId, (byBuilding.get(p.buildingId) ?? 0) + 1);
  const yields = yieldByCommunity();
  return {
    communities: {
      type: "FeatureCollection" as const,
      features: s.communities.map((c) => {
        const st = askingStats(s.properties.filter((p) => p.communityId === c.id));
        return {
          type: "Feature" as const, id: c.id,
          properties: { id: c.id, slug: c.slug, name: c.name, listings: st.saleCount + st.rentCount, salePsf: st.avgSalePsf ?? null, avgRent: st.avgAnnualRent ?? null, yield: yields[c.slug] ?? null },
          geometry: { type: "Polygon" as const, coordinates: [c.boundary] },
        };
      }),
    },
    buildings: {
      type: "FeatureCollection" as const,
      features: s.buildings.map((b) => ({
        type: "Feature" as const, id: b.id,
        properties: { id: b.id, slug: b.slug, name: b.name, communityId: b.communityId, matches: byBuilding.get(b.id) ?? 0, completion: b.completionStatus, buildingType: b.buildingType },
        geometry: { type: "Point" as const, coordinates: b.location },
      })),
    },
    listings: {
      type: "FeatureCollection" as const,
      features: matched.map((p) => ({
        type: "Feature" as const, id: p.id,
        properties: { id: p.id, price: p.price, tx: p.transaction, beds: p.bedrooms, type: p.propertyType, buildingId: p.buildingId ?? null, communityId: p.communityId },
        geometry: { type: "Point" as const, coordinates: p.location },
      })),
    },
    total: matched.length,
  };
}

/** Suggestions for autocomplete. */
export function suggest(q: string, limit = 8) {
  const s = db();
  const n = q.toLowerCase().trim();
  if (!n) return [];
  type Sug = { kind: "area" | "building" | "project" | "developer" | "property"; label: string; sub: string; href: string; score: number };
  const out: Sug[] = [];
  const score = (name: string) => {
    const l = name.toLowerCase();
    if (l.startsWith(n)) return 3;
    if (l.split(/\s+/).some((w) => w.startsWith(n))) return 2;
    return l.includes(n) ? 1 : 0;
  };
  const alias: Record<string, string> = { jvc: "jumeirah-village-circle", jlt: "jumeirah-lake-towers", dso: "dubai-silicon-oasis" };
  for (const c of s.communities) {
    const sc = Math.max(score(c.name), alias[n] === c.slug ? 4 : 0);
    if (sc) out.push({ kind: "area", label: c.name, sub: "Area / community", href: `/dubai/areas/${c.slug}`, score: sc + 1 });
  }
  for (const b of s.buildings) {
    const sc = score(b.name);
    if (sc) out.push({ kind: "building", label: b.name, sub: `Building · ${s.communities.find((c) => c.id === b.communityId)?.name ?? ""} · DEMO`, href: `/dubai/buildings/${b.slug}`, score: sc });
  }
  for (const p of s.projects) {
    const sc = score(p.name);
    if (sc) out.push({ kind: "project", label: p.name, sub: `Project · ${s.developers.find((d) => d.id === p.developerId)?.shortName ?? ""}`, href: `/dubai/projects/${p.slug}`, score: sc });
  }
  for (const d of s.developers) {
    const sc = Math.max(score(d.name), score(d.shortName));
    if (sc) out.push({ kind: "developer", label: d.name, sub: "Developer", href: `/dubai/developers/${d.slug}`, score: sc + 0.5 });
  }
  if (/^dxb-/i.test(n)) for (const p of s.properties.filter((p) => p.id.toLowerCase().startsWith(n)).slice(0, 5)) out.push({ kind: "property", label: p.id, sub: p.title, href: `/dubai/property/${p.id}`, score: 5 });
  return out.sort((a, b) => b.score - a.score).slice(0, limit).map(({ score: _s, ...r }) => r);
}
