/**
 * DEMO DATA GENERATOR
 * Generates FICTIONAL buildings, projects, agents, listings and historical market
 * series. Every record is flagged isDemo=true and verification="demo". Positions are
 * placed inside real communities (approximate). Deterministic (seeded).
 */
import type { Agency, Agent, Building, MarketSeries, Project, Property, PropertyType } from "../types";
import { COMMUNITIES, DEMO_MARKET_BASE, IMAGES } from "./communities";
import { DEVELOPERS } from "./developers";
import { mulberry32, offsetKm } from "./geo";

const rand = mulberry32(20261121);
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const between = (a: number, b: number) => a + rand() * (b - a);
const UPDATED = "2026-11-15";
const DEMO = { dataSourceId: "src-demo", verification: "demo" as const, updatedAt: UPDATED, isDemo: true };

export const AGENCIES: Agency[] = [
  { id: "agy-1", name: "Skyline Realty (DEMO)", orn: "DEMO-ORN-0001", isDemo: true },
  { id: "agy-2", name: "Gulf Keys Property (DEMO)", orn: "DEMO-ORN-0002", isDemo: true },
  { id: "agy-3", name: "Harbour & Dune Estates (DEMO)", orn: "DEMO-ORN-0003", isDemo: true },
];

const AGENT_NAMES = ["Layla Haddad", "Omar Siddiqui", "Sophie Turner", "Rahul Menon", "Elena Petrova", "Yousef Al Amiri", "Grace Okafor", "Daniel Costa"];
const LANGS = [["English", "Arabic"], ["English", "Urdu", "Hindi"], ["English", "French"], ["English", "Malayalam"], ["English", "Russian"], ["Arabic", "English"], ["English"], ["English", "Portuguese", "Spanish"]];
export const AGENTS: Agent[] = AGENT_NAMES.map((name, i) => ({
  id: `agt-${i + 1}`,
  name: `${name} (DEMO)`,
  agencyId: AGENCIES[i % 3].id,
  phone: `+971500000${100 + i}`,
  whatsapp: `971500000${100 + i}`,
  email: `agent${i + 1}@example.com`,
  brn: `DEMO-BRN-${40000 + i * 7}`,
  languages: LANGS[i],
  isDemo: true,
  active: true,
}));

const NAME_A = ["Aurelia", "Solenne", "Veridian", "Cobalt", "Ivory", "Lumen", "Opaline", "Saffron", "Astra", "Halcyon", "Zephyr", "Celeste", "Onyx", "Amberly", "Linden", "Cypress", "Marlow", "Seren", "Vesperine", "Altair", "Juniper", "Tamarind", "Quill", "Sable", "Wren", "Eloria", "Kestrel", "Brisa", "Nuvola", "Orrin", "Pallas", "Thessaly", "Calloway", "Dunmore", "Elmstead", "Fairhaven", "Galloway", "Harrow", "Islay", "Larkspur", "Mirabel", "Norland"];
const NAME_B_TOWER = ["Residences", "Tower", "Heights", "Point"];
const NAME_B_MID = ["Residences", "House", "Court", "Terraces", "Gardens"];
const NAME_B_VILLA = ["Villas", "Townhouses", "Gardens", "Estates"];
const HIGH_RISE = ["downtown-dubai", "dubai-marina", "business-bay", "jumeirah-lake-towers", "dubai-creek-harbour"];

const AMENITIES_TOWER = ["Swimming pool", "Gym", "Concierge", "24/7 security", "Children's play area", "Covered parking", "Residents' lounge", "Rooftop terrace", "BBQ area", "Retail at podium"];
const AMENITIES_VILLA = ["Community pool", "Parks and jogging track", "Gated security", "Clubhouse", "Tennis courts", "Children's play area", "Private gardens", "Covered parking"];

const TOWER_IMAGES = [IMAGES.tower1, IMAGES.tower2, IMAGES.skyline, IMAGES.marina, IMAGES.downtown, IMAGES.dubai2];
const APT_INTERIORS = [IMAGES.interior1, IMAGES.interior2, IMAGES.interior3, IMAGES.living, IMAGES.kitchen, IMAGES.bedroom];
const VILLA_IMAGES = [IMAGES.villa1, IMAGES.villa2, IMAGES.house1, IMAGES.house2, IMAGES.house3];

const CORE = new Set(["downtown-dubai", "dubai-marina", "business-bay", "jumeirah-village-circle", "dubai-south", "dubai-hills-estate", "palm-jumeirah", "al-furjan", "dubai-silicon-oasis", "meydan"]);

let nameIdx = 0;
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const DEMO_PROJECTS: Project[] = [];
export const BUILDINGS: Building[] = [];
const buildingFactor: Record<string, number> = {};

for (const c of COMMUNITIES) {
  const base = DEMO_MARKET_BASE[c.slug];
  const fictionalDev = DEVELOPERS.find((d) => d.isFictional && d.areas.includes(c.slug)) ?? DEVELOPERS.find((d) => d.isFictional)!;
  const count = CORE.has(c.slug) ? 3 : 2;
  const projectId = `prj-${c.slug}-demo-collection`;
  const rx = 0.55;
  const offsets: [number, number][] = [[-rx, 0.25], [rx * 0.8, -0.3], [0.1, rx * 0.9], [-0.2, -rx]];
  const blds: Building[] = [];
  for (let i = 0; i < count; i++) {
    const isVilla = !!base.villa && i === count - 1;
    const isCommercial = c.slug === "business-bay" && i === 1;
    const offPlan = (c.lifestyle === "emerging" || ["business-bay", "meydan", "dubai-creek-harbour", "jumeirah-village-circle"].includes(c.slug)) && i === 0;
    const nameA = NAME_A[nameIdx++ % NAME_A.length];
    const highRise = HIGH_RISE.includes(c.slug);
    const name = `${nameA} ${isVilla ? pick(NAME_B_VILLA) : isCommercial ? "Business Centre" : pick(highRise ? NAME_B_TOWER : NAME_B_MID)}`;
    const slug = `${slugify(name)}-${c.slug}`;
    const [e, n] = offsets[i];
    const floors = isVilla ? 2 : highRise ? Math.round(between(32, 68)) : Math.round(between(8, 22));
    const year = offPlan ? 2027 + Math.floor(rand() * 3) : 2008 + Math.floor(rand() * 17);
    const factor = +between(0.9, 1.15).toFixed(3);
    const id = `bld-${slug}`;
    buildingFactor[id] = factor;
    blds.push({
      id, slug, name,
      communityId: c.id,
      projectId,
      developerId: fictionalDev.id,
      location: offsetKm(c.center, e * (1 + rand() * 0.3), n * (1 + rand() * 0.3)),
      locationVerification: "demo",
      buildingType: isVilla ? (rand() > 0.5 ? "villa-cluster" : "townhouse-cluster") : isCommercial ? "commercial-tower" : highRise ? "residential-tower" : "mid-rise",
      completionStatus: offPlan ? "off-plan" : "ready",
      completionYear: year,
      floors,
      unitsTotal: isVilla ? Math.round(between(80, 260)) : Math.round(floors * between(6, 12)),
      description: `${name} is a FICTIONAL ${offPlan ? "off-plan" : "completed"} ${isVilla ? "villa/townhouse cluster" : isCommercial ? "commercial office tower" : "residential building"} created for the ${c.name} demo dataset. All specifications shown are demo values for illustrating the platform and do not describe a real building.`,
      amenities: (isVilla ? AMENITIES_VILLA : AMENITIES_TOWER).filter(() => rand() > 0.3),
      parking: isVilla ? "Private driveway, 2 spaces (demo)" : `${rand() > 0.5 ? "1–2" : "1"} allocated basement space(s) per unit (demo)`,
      serviceChargePerSqft: +(isVilla ? between(4, 9) : between(13, 24)).toFixed(1),
      serviceChargeVerification: "demo",
      transport: c.transport.slice(0, 2),
      landmarks: c.connectivity.slice(0, 2),
      images: isVilla ? [VILLA_IMAGES[i % 5], VILLA_IMAGES[(i + 2) % 5], IMAGES.living] : [TOWER_IMAGES[(nameIdx + i) % 6], TOWER_IMAGES[(nameIdx + i + 2) % 6], IMAGES.living],
      ...DEMO,
    });
  }
  BUILDINGS.push(...blds);
  DEMO_PROJECTS.push({
    id: projectId,
    slug: `${c.slug}-demo-collection`,
    name: `${c.name} Collection (DEMO)`,
    developerId: fictionalDev.id,
    communityId: c.id,
    description: `FICTIONAL demo project grouping ${blds.length} demo buildings in ${c.name}. Created to demonstrate the developer → project → building → listing structure.`,
    status: blds.some((b) => b.completionStatus === "off-plan") ? "under-construction" : "completed",
    statusVerification: "demo",
    handoverYear: Math.max(...blds.map((b) => b.completionYear ?? 2020)),
    location: c.center,
    propertyTypes: Array.from(new Set(blds.map((b) => (b.buildingType === "villa-cluster" ? "villa" : b.buildingType === "townhouse-cluster" ? "townhouse" : b.buildingType === "commercial-tower" ? "commercial" : "apartment")))) as PropertyType[],
    isRealReference: false,
    image: blds[0].images[0],
    ...DEMO,
  });
}

/* ----------------------------- Listings ------------------------------ */
const APT_SIZES: Record<number, [number, number]> = { 0: [380, 520], 1: [680, 900], 2: [1050, 1400], 3: [1500, 2000], 4: [2400, 3300] };
const VILLA_SIZES: Record<number, [number, number]> = { 3: [2300, 2900], 4: [3000, 4200], 5: [4500, 6500] };
const VIEWS_BY: Record<string, string[]> = {
  "downtown-dubai": ["Burj Khalifa view", "Fountain view", "Boulevard view", "City view"],
  "dubai-marina": ["Marina view", "Sea view", "Partial sea view", "City view"],
  "business-bay": ["Canal view", "Burj Khalifa view", "City view"],
  "palm-jumeirah": ["Sea view", "Atlantis view", "Marina skyline view"],
  "dubai-hills-estate": ["Golf course view", "Park view", "Community view"],
  "damac-hills": ["Golf course view", "Community view"],
  "jumeirah-lake-towers": ["Lake view", "Marina skyline view", "City view"],
  "dubai-creek-harbour": ["Creek view", "Downtown skyline view", "Sanctuary view"],
};
const DEFAULT_VIEWS = ["Community view", "Pool view", "City view", "Park view"];
const FEATURES_APT = ["Balcony", "Built-in wardrobes", "Central A/C", "Kitchen appliances", "Shared pool", "Shared gym", "Covered parking", "Security", "Maid's room", "Study", "Walk-in closet"];
const FEATURES_VILLA = ["Private garden", "Private pool", "Maid's room", "Driver's room", "Roof terrace", "Covered parking", "Built-in wardrobes", "Central A/C", "Storage room"];

const bedsLabel = (b: number) => (b === 0 ? "Studio" : `${b}-Bed`);
const round = (v: number, step: number) => Math.round(v / step) * step;

export const PROPERTIES: Property[] = [];
let saleSeq = 10100;
let rentSeq = 20100;

function listedAt(): string {
  const d = new Date("2026-11-15T09:00:00Z");
  d.setUTCDate(d.getUTCDate() - Math.floor(rand() * 95));
  return d.toISOString();
}

for (const b of BUILDINGS) {
  const c = COMMUNITIES.find((x) => x.id === b.communityId)!;
  const base = DEMO_MARKET_BASE[c.slug];
  const f = buildingFactor[b.id];
  const isVilla = b.buildingType === "villa-cluster" || b.buildingType === "townhouse-cluster";
  const isCommercial = b.buildingType === "commercial-tower";
  const offPlan = b.completionStatus === "off-plan";
  const nSale = isVilla ? 3 : 6;
  const nRent = offPlan ? 0 : isVilla ? 2 : 4;
  for (let k = 0; k < nSale + nRent; k++) {
    const transaction = k < nSale ? "sale" : "rent";
    let beds: number;
    let ptype: PropertyType;
    let size: number;
    if (isCommercial) {
      beds = 0; ptype = "commercial"; size = Math.round(between(650, 3200));
    } else if (isVilla) {
      beds = pick([3, 3, 4, 4, 5]);
      ptype = b.buildingType === "villa-cluster" ? "villa" : "townhouse";
      const [lo, hi] = VILLA_SIZES[beds];
      size = Math.round(between(lo, hi) * (c.slug === "palm-jumeirah" ? 1.8 : 1));
    } else {
      const weights = c.slug === "palm-jumeirah" || c.slug === "downtown-dubai" ? [0, 1, 1, 2, 2, 3, 3, 4] : [0, 0, 1, 1, 1, 2, 2, 3];
      beds = pick(weights);
      ptype = beds === 0 ? "studio" : beds >= 4 && rand() > 0.4 ? "penthouse" : "apartment";
      const [lo, hi] = APT_SIZES[beds];
      size = Math.round(between(lo, hi) * (ptype === "penthouse" ? 1.4 : 1));
    }
    const premium = ptype === "penthouse" ? 1.25 : ptype === "villa" ? 0.92 : 1;
    const noise = between(0.9, 1.1);
    const salePrice = round(size * base.salePsf * f * premium * noise * (offPlan ? 0.93 : 1), 5000);
    const rentPrice = round(size * base.rentPsf * f * premium * noise, 1000);
    const price = transaction === "sale" ? salePrice : rentPrice;
    const id = transaction === "sale" ? `DXB-S-${saleSeq++}` : `DXB-R-${rentSeq++}`;
    const listed = listedAt();
    const dropped = rand() > 0.8;
    const priceHistory = dropped
      ? [{ date: listed, price: round(price * 1.05, transaction === "sale" ? 5000 : 1000) }, { date: new Date(new Date(listed).getTime() + 14 * 864e5).toISOString(), price }]
      : [{ date: listed, price }];
    const typeLabel = ptype === "commercial" ? "Office" : ptype === "studio" ? "Studio Apartment" : `${bedsLabel(beds)} ${ptype[0].toUpperCase()}${ptype.slice(1)}`;
    const VIEWS = VIEWS_BY[c.slug] ?? DEFAULT_VIEWS;
    const view = isVilla ? pick(["Community view", "Park view", "Golf course view", "Sea view"].filter((v) => c.slug === "palm-jumeirah" || v !== "Sea view")) : pick(VIEWS);
    const furnishing = isCommercial ? "unfurnished" : pick(["furnished", "unfurnished", "semi-furnished", "unfurnished"] as const);
    const images = isVilla ? [b.images[0], VILLA_IMAGES[(k + 1) % 5], IMAGES.living, IMAGES.kitchen, IMAGES.bedroom] : isCommercial ? [b.images[0], IMAGES.office, b.images[1]] : [APT_INTERIORS[k % 6], APT_INTERIORS[(k + 1) % 6], APT_INTERIORS[(k + 3) % 6], b.images[0], IMAGES.kitchen];
    const floor = isVilla ? undefined : Math.max(1, Math.round(between(1, (b.floors ?? 10) - 1)));
    PROPERTIES.push({
      id,
      title: `${typeLabel} ${transaction === "sale" ? "for Sale" : "for Rent"} in ${b.name}`,
      description: `DEMO LISTING — this is fictional sample data. ${typeLabel.toLowerCase()} of approx. ${size.toLocaleString("en-US")} sq ft in ${b.name}, ${c.name}, with ${view.toLowerCase()}. ${offPlan ? `Off-plan unit with expected handover ${b.completionYear}.` : "Ready unit."} ${furnishing === "furnished" ? "Offered fully furnished." : ""} Prices, specifications and availability shown are illustrative only.`,
      transaction, propertyType: ptype, completion: offPlan ? "off-plan" : "ready", status: "published",
      price, bedrooms: beds,
      bathrooms: isCommercial ? 1 : Math.max(1, beds + (beds >= 2 && rand() > 0.5 ? 1 : 0)),
      sizeSqft: size, furnishing, floor, view,
      parkingSpaces: isVilla ? 2 : beds >= 3 ? 2 : 1,
      condition: offPlan ? "new" : pick(["excellent", "good", "excellent", "new"] as const),
      availableFrom: transaction === "rent" ? new Date(Date.UTC(2026, 10 + Math.floor(rand() * 3), 1 + Math.floor(rand() * 27))).toISOString().slice(0, 10) : undefined,
      handoverDate: offPlan ? `${b.completionYear}-Q${1 + Math.floor(rand() * 4)}` : undefined,
      communityId: c.id, buildingId: b.id, developerId: b.developerId,
      agentId: AGENTS[Math.floor(rand() * AGENTS.length)].id,
      location: offsetKm(b.location, between(-0.09, 0.09), between(-0.09, 0.09)),
      images,
      floorPlan: rand() > 0.5 ? "demo-floorplan" : undefined,
      features: (isVilla ? FEATURES_VILLA : FEATURES_APT).filter(() => rand() > 0.45),
      permitNumber: `DEMO-${Math.floor(between(1000000, 9999999))}`,
      permitVerified: false,
      chequesAccepted: transaction === "rent" ? pick([1, 2, 4, 6, 12]) : undefined,
      listedAt: listed, priceHistory, views: Math.floor(between(20, 2400)),
      ...DEMO,
    });
  }
}

/* --------------------------- Market series --------------------------- */
const QUARTERS: string[] = [];
for (let y = 2023; y <= 2026; y++) for (let q = 1; q <= 4; q++) QUARTERS.push(`${y}-Q${q}`);
export const PERIODS = QUARTERS.filter((q) => q >= "2023-Q4" && q <= "2026-Q3");

function series(base: { salePsf: number; rentPsf: number }, typicalSize: number, growth: number, seed: number) {
  const r = mulberry32(seed);
  const n = PERIODS.length;
  return PERIODS.map((period, i) => {
    const t = i - (n - 1);
    const salePsf = Math.round(base.salePsf * Math.pow(1 + growth, t) * (1 + (r() - 0.5) * 0.02));
    const rentPsf = base.rentPsf * Math.pow(1 + growth * 0.8, t) * (1 + (r() - 0.5) * 0.02);
    return { period, avgSalePsf: salePsf, avgSalePrice: round(salePsf * typicalSize, 5000), avgAnnualRent: round(rentPsf * typicalSize, 500), grossYield: +((rentPsf / salePsf) * 100).toFixed(2) };
  });
}

const GROWTH: Record<string, number> = {
  "downtown-dubai": 0.022, "dubai-marina": 0.02, "business-bay": 0.024, "jumeirah-village-circle": 0.021, "dubai-south": 0.028,
  "dubai-hills-estate": 0.027, "palm-jumeirah": 0.03, "al-furjan": 0.022, "dubai-silicon-oasis": 0.016, meydan: 0.023,
  "arabian-ranches": 0.02, "damac-hills": 0.019, "jumeirah-lake-towers": 0.018, "international-city": 0.014, "motor-city": 0.017, "dubai-creek-harbour": 0.024,
};

export const MARKET_SERIES: MarketSeries[] = [
  ...COMMUNITIES.map((c, i) => ({ id: `ms-${c.slug}`, scope: "community" as const, scopeId: c.id, basis: "asking" as const, points: series(DEMO_MARKET_BASE[c.slug], DEMO_MARKET_BASE[c.slug].villa ? 1600 : 1000, GROWTH[c.slug] ?? 0.02, 1000 + i), ...DEMO })),
  ...BUILDINGS.map((b, i) => {
    const c = COMMUNITIES.find((x) => x.id === b.communityId)!;
    const base = DEMO_MARKET_BASE[c.slug];
    const f = buildingFactor[b.id];
    return { id: `ms-${b.slug}`, scope: "building" as const, scopeId: b.id, basis: "asking" as const, points: series({ salePsf: base.salePsf * f, rentPsf: base.rentPsf * f }, 1000, (GROWTH[c.slug] ?? 0.02) * between(0.8, 1.2), 5000 + i), ...DEMO };
  }),
  { id: "ms-dubai", scope: "city", scopeId: "dubai", basis: "asking", points: series({ salePsf: 1650, rentPsf: 118 }, 1000, 0.022, 99), ...DEMO },
];
