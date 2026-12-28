import type { Building, Community, Developer, Property, PropertyType, Project } from "./types";

export interface Filters {
  q?: string;
  transaction?: "sale" | "rent";
  types?: PropertyType[];
  completion?: "ready" | "off-plan";
  community?: string;
  building?: string;
  developer?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number[]; // 4 = 4+
  minSize?: number;
  maxSize?: number;
  furnishing?: "furnished" | "unfurnished" | "semi-furnished";
  moveIn?: string;
  rentPeriod?: "annual" | "monthly";
  minYield?: number;
  sort?: "relevance" | "price-asc" | "price-desc" | "newest" | "psf-asc" | "psf-desc" | "yield-desc";
  page?: number;
  pageSize?: number;
}

const TYPES: PropertyType[] = ["apartment", "villa", "townhouse", "penthouse", "commercial", "studio"];
const num = (v: string | null | undefined) => {
  if (v === null || v === undefined || v === "") return undefined;
  const n = Number(v);
  return isFinite(n) && n >= 0 ? n : undefined;
};

export function parseFilters(sp: URLSearchParams | Record<string, string | string[] | undefined>): Filters {
  const get = (k: string): string | undefined => {
    if (sp instanceof URLSearchParams) return sp.get(k) ?? undefined;
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const tx = get("transaction") ?? get("tx");
  const types = (get("types") ?? get("type") ?? "").split(",").filter((t): t is PropertyType => TYPES.includes(t as PropertyType));
  const beds = (get("beds") ?? "").split(",").filter((b) => b !== "").map((b) => Number(b)).filter((b) => Number.isInteger(b) && b >= 0 && b <= 4);
  const sort = get("sort");
  const completion = get("completion");
  const furnishing = get("furnishing");
  return {
    q: get("q")?.slice(0, 120) || undefined,
    transaction: tx === "sale" || tx === "rent" ? tx : undefined,
    types: types.length ? types : undefined,
    completion: completion === "ready" || completion === "off-plan" ? completion : undefined,
    community: get("community")?.slice(0, 80) || undefined,
    building: get("building")?.slice(0, 120) || undefined,
    developer: get("developer")?.slice(0, 80) || undefined,
    minPrice: num(get("minPrice")),
    maxPrice: num(get("maxPrice")),
    beds: beds.length ? beds : undefined,
    minSize: num(get("minSize")),
    maxSize: num(get("maxSize")),
    furnishing: furnishing === "furnished" || furnishing === "unfurnished" || furnishing === "semi-furnished" ? furnishing : undefined,
    moveIn: /^\d{4}-\d{2}-\d{2}$/.test(get("moveIn") ?? "") ? get("moveIn") : undefined,
    rentPeriod: get("rentPeriod") === "monthly" ? "monthly" : undefined,
    minYield: num(get("minYield")),
    sort: (["relevance", "price-asc", "price-desc", "newest", "psf-asc", "psf-desc", "yield-desc"] as const).find((s) => s === sort),
    page: num(get("page")),
    pageSize: num(get("pageSize")),
  };
}

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  const set = (k: string, v: unknown) => {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return;
    p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  };
  set("q", f.q); set("transaction", f.transaction); set("types", f.types); set("completion", f.completion);
  set("community", f.community); set("building", f.building); set("developer", f.developer);
  set("minPrice", f.minPrice); set("maxPrice", f.maxPrice); set("beds", f.beds); set("minSize", f.minSize); set("maxSize", f.maxSize);
  set("furnishing", f.furnishing); set("moveIn", f.moveIn); set("rentPeriod", f.rentPeriod); set("minYield", f.minYield);
  set("sort", f.sort && f.sort !== "relevance" ? f.sort : undefined); set("page", f.page && f.page > 1 ? f.page : undefined);
  return p.toString();
}

export interface SearchContext {
  communities: Community[];
  buildings: Building[];
  developers: Developer[];
  projects: Project[];
  yieldByCommunity?: Record<string, number>;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function textScore(p: Property, q: string, ctx: SearchContext): number {
  const nq = norm(q);
  if (!nq) return 1;
  if (p.id.toLowerCase() === q.toLowerCase().trim()) return 100;
  const com = ctx.communities.find((c) => c.id === p.communityId);
  const bld = ctx.buildings.find((b) => b.id === p.buildingId);
  const dev = ctx.developers.find((d) => d.id === p.developerId);
  const prj = bld?.projectId ? ctx.projects.find((x) => x.id === bld.projectId) : undefined;
  const hay = norm([p.id, p.title, p.propertyType, p.view, com?.name, bld?.name, dev?.name, prj?.name, p.features.join(" ")].filter(Boolean).join(" "));
  const tokens = nq.split(" ").filter((t) => t.length > 1);
  if (!tokens.length) return 1;
  let score = 0;
  for (const t of tokens) if (hay.includes(t)) score += t.length > 3 ? 2 : 1;
  if (com && norm(com.name).includes(nq)) score += 6;
  if (bld && norm(bld.name).includes(nq)) score += 8;
  return score / tokens.length >= 1 ? score : 0;
}

export function applyFilters(all: Property[], f: Filters, ctx: SearchContext) {
  const comId = f.community ? ctx.communities.find((c) => c.slug === f.community)?.id : undefined;
  const bldId = f.building ? ctx.buildings.find((b) => b.slug === f.building)?.id : undefined;
  const devId = f.developer ? ctx.developers.find((d) => d.slug === f.developer)?.id : undefined;
  const priceFactor = f.transaction === "rent" && f.rentPeriod === "monthly" ? 12 : 1;
  const slugOf = (p: Property) => ctx.communities.find((c) => c.id === p.communityId)?.slug ?? "";
  const scored: { p: Property; s: number }[] = [];
  for (const p of all) {
    if (p.status !== "published") continue;
    if (f.transaction && p.transaction !== f.transaction) continue;
    if (f.types && !f.types.includes(p.propertyType) && !(f.types.includes("apartment") && (p.propertyType === "studio" || p.propertyType === "penthouse"))) continue;
    if (f.completion && p.completion !== f.completion) continue;
    if (f.community && p.communityId !== comId) continue;
    if (f.building && p.buildingId !== bldId) continue;
    if (f.developer && p.developerId !== devId) continue;
    if (f.minPrice !== undefined && p.price < f.minPrice * priceFactor) continue;
    if (f.maxPrice !== undefined && p.price > f.maxPrice * priceFactor) continue;
    if (f.beds && !f.beds.some((b) => (b === 4 ? p.bedrooms >= 4 : p.bedrooms === b))) continue;
    if (f.minSize !== undefined && p.sizeSqft < f.minSize) continue;
    if (f.maxSize !== undefined && p.sizeSqft > f.maxSize) continue;
    if (f.furnishing && p.furnishing !== f.furnishing) continue;
    if (f.moveIn && p.transaction === "rent" && p.availableFrom && p.availableFrom > f.moveIn) continue;
    if (f.minYield !== undefined && ctx.yieldByCommunity && (ctx.yieldByCommunity[slugOf(p)] ?? 0) < f.minYield) continue;
    const s = f.q ? textScore(p, f.q, ctx) : 1;
    if (s <= 0) continue;
    scored.push({ p, s });
  }
  const psf = (p: Property) => p.price / p.sizeSqft;
  const y = (p: Property) => ctx.yieldByCommunity?.[slugOf(p)] ?? 0;
  scored.sort((a, b) => {
    switch (f.sort ?? "relevance") {
      case "price-asc": return a.p.price - b.p.price;
      case "price-desc": return b.p.price - a.p.price;
      case "newest": return b.p.listedAt.localeCompare(a.p.listedAt);
      case "psf-asc": return psf(a.p) - psf(b.p);
      case "psf-desc": return psf(b.p) - psf(a.p);
      case "yield-desc": return y(b.p) - y(a.p);
      default: return b.s - a.s || b.p.listedAt.localeCompare(a.p.listedAt);
    }
  });
  return scored.map((x) => x.p);
}

/* ---------------- Natural-language query → filters (rule-based) ---------------- */

export interface ParsedQuery { filters: Filters; explanation: string[]; intent: { investment: boolean } }

const WORD_NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, studio: 0 };

function parseAmount(raw: string, unit?: string): number {
  const n = parseFloat(raw.replace(/,/g, ""));
  const u = (unit ?? "").toLowerCase();
  if (u.startsWith("m")) return n * 1_000_000;
  if (u.startsWith("k") || u.startsWith("th")) return n * 1_000;
  return n;
}

export function parseNaturalQuery(text: string, ctx: Pick<SearchContext, "communities" | "buildings" | "developers">): ParsedQuery {
  const t = text.toLowerCase();
  const f: Filters = {};
  const why: string[] = [];

  if (/\b(rent|rental|lease|to let|per month|monthly|per year|yearly)\b/.test(t) && !/\brental (potential|yield|return)/.test(t)) {
    f.transaction = "rent"; why.push("Transaction: rent");
  } else if (/\b(buy|purchase|sale|invest|own)\b/.test(t) || /\bunder aed\b|\bmillion\b|\bm\b/.test(t)) {
    f.transaction = "sale"; why.push("Transaction: buy");
  }
  if (/\bmonthly|per month|a month\b/.test(t) && f.transaction === "rent") f.rentPeriod = "monthly";

  const bedMatch = t.match(/\b(\d|one|two|three|four|five)\s*[- ]?\s*(bed|bedroom|br|bhk)/);
  if (bedMatch) {
    const b = WORD_NUM[bedMatch[1]] ?? Number(bedMatch[1]);
    f.beds = [Math.min(4, b)]; why.push(`Bedrooms: ${b}`);
  } else if (/\bstudio\b/.test(t)) { f.beds = [0]; why.push("Bedrooms: studio"); }

  const types: PropertyType[] = [];
  if (/\bvilla/.test(t)) types.push("villa");
  if (/\btownhouse|town house/.test(t)) types.push("townhouse");
  if (/\bpenthouse/.test(t)) types.push("penthouse");
  if (/\b(apartment|flat|unit)\b/.test(t)) types.push("apartment");
  if (/\b(office|commercial|shop|retail)\b/.test(t)) types.push("commercial");
  if (types.length) { f.types = types; why.push(`Type: ${types.join(", ")}`); }

  if (/\boff[- ]?plan\b/.test(t)) { f.completion = "off-plan"; why.push("Completion: off-plan"); }
  else if (/\bready\b/.test(t)) { f.completion = "ready"; why.push("Completion: ready"); }
  if (/\bfurnished\b/.test(t) && !/unfurnished/.test(t)) { f.furnishing = "furnished"; why.push("Furnished"); }
  if (/\bunfurnished\b/.test(t)) { f.furnishing = "unfurnished"; why.push("Unfurnished"); }

  const amount = "(\\d[\\d,]*(?:\\.\\d+)?)\\s*(m|mn|million|k|thousand)?";
  const under = t.match(new RegExp(`(?:under|below|less than|max(?:imum)?|up to|upto|budget(?: of)?|within)\\s*(?:aed|dhs|dh)?\\s*${amount}`));
  const over = t.match(new RegExp(`(?:over|above|more than|min(?:imum)?|from|at least)\\s*(?:aed|dhs|dh)?\\s*${amount}`));
  const between = t.match(new RegExp(`between\\s*(?:aed)?\\s*${amount}\\s*(?:and|-|to)\\s*(?:aed)?\\s*${amount}`));
  if (between) {
    f.minPrice = parseAmount(between[1], between[2] ?? between[4]);
    f.maxPrice = parseAmount(between[3], between[4]);
  } else {
    if (under) f.maxPrice = parseAmount(under[1], under[2]);
    if (over) f.minPrice = parseAmount(over[1], over[2]);
  }
  if (f.maxPrice || f.minPrice) why.push(`Price: ${f.minPrice ? `from AED ${f.minPrice.toLocaleString()}` : ""}${f.minPrice && f.maxPrice ? " " : ""}${f.maxPrice ? `up to AED ${f.maxPrice.toLocaleString()}` : ""}${f.rentPeriod === "monthly" ? " per month" : ""}`);

  const aliases: Record<string, string> = { jvc: "jumeirah-village-circle", jlt: "jumeirah-lake-towers", dso: "dubai-silicon-oasis", "the palm": "palm-jumeirah", downtown: "downtown-dubai", marina: "dubai-marina", "creek harbour": "dubai-creek-harbour", "dubai hills": "dubai-hills-estate" };
  let community: Community | undefined = ctx.communities.find((c) => t.includes(c.name.toLowerCase()));
  if (!community) for (const [k, slug] of Object.entries(aliases)) if (new RegExp(`\\b${k}\\b`).test(t)) { community = ctx.communities.find((c) => c.slug === slug); break; }
  if (community) { f.community = community.slug; why.push(`Area: ${community.name}`); }
  const building = ctx.buildings.find((b) => t.includes(b.name.toLowerCase()));
  if (building) { f.building = building.slug; why.push(`Building: ${building.name}`); }
  const developer = ctx.developers.find((d) => d.shortName.length > 3 && t.includes(d.shortName.toLowerCase()));
  if (developer) { f.developer = developer.slug; why.push(`Developer: ${developer.name}`); }

  const investment = /\b(yield|rental potential|return|roi|invest|investment|income)\b/.test(t);
  if (investment && f.transaction !== "rent") {
    f.sort = "yield-desc";
    if (/\bgood|high|strong|better|best\b/.test(t)) f.minYield = 6.5;
    why.push("Ranking by estimated gross yield" + (f.minYield ? " (≥ 6.5%)" : ""));
  }
  if (!why.length) { f.q = text.slice(0, 120); why.push(`Keyword search: “${text.slice(0, 60)}”`); }
  return { filters: f, explanation: why, intent: { investment } };
}
