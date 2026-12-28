import type { Developer, Project, DataSource, POI } from "../types";
import { IMAGES } from "./communities";

const UPDATED = "2026-10-31";

type DevSeed = Omit<Developer, "id" | "dataSourceId" | "verification" | "updatedAt" | "isDemo" | "partnership" | "isFictional"> & { isFictional?: boolean };

/**
 * Real developers are listed as a public directory only. Descriptions are brief,
 * general summaries of publicly known information ("indicative").
 * NO partnership, endorsement or data-sharing agreement is implied.
 */
const REAL: DevSeed[] = [
  { slug: "emaar", name: "Emaar Properties", shortName: "Emaar", description: "Dubai-headquartered master developer known for Downtown Dubai, Burj Khalifa, Dubai Hills Estate (with Meraas) and Dubai Creek Harbour.", founded: "1997", headquarters: "Dubai", website: "https://www.emaar.com", areas: ["downtown-dubai", "dubai-hills-estate", "dubai-creek-harbour", "arabian-ranches", "dubai-marina"], logoColor: "#1f2937" },
  { slug: "damac", name: "DAMAC Properties", shortName: "DAMAC", description: "Private developer of luxury residential and hospitality projects, including the DAMAC Hills master community.", founded: "2002", headquarters: "Dubai", website: "https://www.damacproperties.com", areas: ["damac-hills", "business-bay", "dubai-marina"], logoColor: "#111827" },
  { slug: "nakheel", name: "Nakheel", shortName: "Nakheel", description: "Master developer behind Palm Jumeirah, Jumeirah Village and other waterfront and community projects.", founded: "2000", headquarters: "Dubai", website: "https://www.nakheel.com", areas: ["palm-jumeirah", "jumeirah-village-circle", "al-furjan", "international-city"], logoColor: "#0f766e" },
  { slug: "sobha-realty", name: "Sobha Realty", shortName: "Sobha", description: "Developer known for its vertically integrated construction model and the Sobha Hartland communities in Mohammed Bin Rashid City.", headquarters: "Dubai", website: "https://www.sobharealty.com", areas: ["meydan"], logoColor: "#7c2d12" },
  { slug: "danube-properties", name: "Danube Properties", shortName: "Danube", description: "Developer of mid-market residential projects, known for flexible payment plans, with projects in Al Furjan, JVC and other communities.", headquarters: "Dubai", website: "https://www.danubeproperties.com", areas: ["al-furjan", "jumeirah-village-circle", "dubai-silicon-oasis"], logoColor: "#1d4ed8" },
  { slug: "dubai-properties", name: "Dubai Properties", shortName: "DP", description: "Developer associated with communities such as Jumeirah Beach Residence and Business Bay projects.", headquarters: "Dubai", areas: ["business-bay", "dubai-marina"], logoColor: "#334155" },
  { slug: "meraas", name: "Meraas", shortName: "Meraas", description: "Developer of lifestyle destinations including City Walk and Bluewaters Island.", headquarters: "Dubai", areas: ["dubai-hills-estate"], logoColor: "#0e7490" },
  { slug: "binghatti", name: "Binghatti", shortName: "Binghatti", description: "Developer known for distinctive architectural designs with projects in JVC, Business Bay and other areas.", headquarters: "Dubai", areas: ["jumeirah-village-circle", "business-bay", "dubai-silicon-oasis"], logoColor: "#18181b" },
  { slug: "azizi", name: "Azizi Developments", shortName: "Azizi", description: "Developer with residential projects across Al Furjan, Meydan (MBR City) and Dubai South, among others.", headquarters: "Dubai", areas: ["al-furjan", "meydan", "dubai-south"], logoColor: "#b45309" },
  { slug: "ellington", name: "Ellington Properties", shortName: "Ellington", description: "Design-led boutique residential developer with projects in JVC, Downtown, Dubai Hills and other communities.", headquarters: "Dubai", areas: ["jumeirah-village-circle", "downtown-dubai", "dubai-hills-estate"], logoColor: "#44403c" },
  { slug: "select-group", name: "Select Group", shortName: "Select", description: "Developer known for waterfront residential towers, including Marina Gate in Dubai Marina.", headquarters: "Dubai", areas: ["dubai-marina", "business-bay"], logoColor: "#1e3a8a" },
  { slug: "mag", name: "MAG Property Development", shortName: "MAG", description: "Developer of residential communities with projects in areas including Dubai South and MBR City.", headquarters: "Dubai", areas: ["dubai-south", "meydan"], logoColor: "#166534" },
  { slug: "omniyat", name: "Omniyat", shortName: "Omniyat", description: "Developer focused on ultra-luxury, architecture-led projects, including The Opus in Business Bay.", headquarters: "Dubai", areas: ["business-bay", "palm-jumeirah"], logoColor: "#0a0a0a" },
  { slug: "reportage", name: "Reportage Properties", shortName: "Reportage", description: "Developer of mid-market residential projects in the UAE, with projects in areas including Dubai South and Dubai Land.", headquarters: "Abu Dhabi", areas: ["dubai-south"], logoColor: "#9f1239" },
  { slug: "samana", name: "Samana Developers", shortName: "Samana", description: "Developer known for apartments with private pools, with projects in JVC, Arjan and other communities.", headquarters: "Dubai", areas: ["jumeirah-village-circle", "dubai-south"], logoColor: "#6d28d9" },
];

/** Fictional developers used to demonstrate the developer → project → building → listing chain. */
const FICTIONAL: DevSeed[] = [
  { slug: "northstar-developments-demo", name: "Northstar Developments (DEMO)", shortName: "Northstar", description: "FICTIONAL demo developer used to illustrate platform features. Not a real company.", areas: ["business-bay", "downtown-dubai", "dubai-marina", "jumeirah-lake-towers", "dubai-creek-harbour"], logoColor: "#0B2545", isFictional: true },
  { slug: "crescent-living-demo", name: "Crescent Living (DEMO)", shortName: "Crescent", description: "FICTIONAL demo developer used to illustrate platform features. Not a real company.", areas: ["jumeirah-village-circle", "al-furjan", "dubai-silicon-oasis", "international-city", "motor-city"], logoColor: "#B08D57", isFictional: true },
  { slug: "oasis-habitat-demo", name: "Oasis Habitat (DEMO)", shortName: "Oasis", description: "FICTIONAL demo developer used to illustrate platform features. Not a real company.", areas: ["dubai-south", "meydan", "damac-hills", "arabian-ranches"], logoColor: "#047857", isFictional: true },
  { slug: "harbourline-properties-demo", name: "Harbourline Properties (DEMO)", shortName: "Harbourline", description: "FICTIONAL demo developer used to illustrate platform features. Not a real company.", areas: ["palm-jumeirah", "dubai-hills-estate"], logoColor: "#1D4E89", isFictional: true },
];

export const DEVELOPERS: Developer[] = [...REAL, ...FICTIONAL].map((d) => ({
  ...d,
  id: `dev-${d.slug}`,
  isFictional: !!d.isFictional,
  partnership: "none",
  dataSourceId: d.isFictional ? "src-demo" : "src-editorial",
  verification: d.isFictional ? "demo" : "indicative",
  updatedAt: UPDATED,
  isDemo: !!d.isFictional,
}));

type ProjSeed = Omit<Project, "id" | "dataSourceId" | "verification" | "updatedAt" | "isDemo" | "image" | "statusVerification"> & { image?: string };

/** Real, publicly known projects (reference only — no specifications claimed). */
const REAL_PROJECTS: ProjSeed[] = [
  { slug: "burj-khalifa", name: "Burj Khalifa", developerId: "dev-emaar", communityId: "com-downtown-dubai", description: "The world's tallest building, completed in 2010, containing residences, offices and a hotel. Listed here as a reference landmark.", status: "completed", handoverYear: 2010, location: [55.2744, 25.1972], propertyTypes: ["apartment"], isRealReference: true, image: IMAGES.downtown },
  { slug: "dubai-hills-estate-master", name: "Dubai Hills Estate (Master Community)", developerId: "dev-emaar", communityId: "com-dubai-hills-estate", description: "Master community within Mohammed Bin Rashid City. Reference entry — individual phases vary in status.", status: "master-community", location: [55.245, 25.11], propertyTypes: ["villa", "townhouse", "apartment"], isRealReference: true, image: IMAGES.villa1 },
  { slug: "dubai-creek-harbour-master", name: "Dubai Creek Harbour (Master Development)", developerId: "dev-emaar", communityId: "com-dubai-creek-harbour", description: "Waterfront master development. Reference entry — phases vary in status.", status: "master-community", location: [55.345, 25.2], propertyTypes: ["apartment"], isRealReference: true, image: IMAGES.skyline },
  { slug: "palm-jumeirah-master", name: "Palm Jumeirah", developerId: "dev-nakheel", communityId: "com-palm-jumeirah", description: "Palm-shaped island master development. Reference entry.", status: "master-community", location: [55.139, 25.1124], propertyTypes: ["villa", "apartment", "penthouse"], isRealReference: true, image: IMAGES.villa2 },
  { slug: "damac-hills-master", name: "DAMAC Hills", developerId: "dev-damac", communityId: "com-damac-hills", description: "Golf-course master community. Reference entry.", status: "master-community", location: [55.25, 25.025], propertyTypes: ["villa", "townhouse", "apartment"], isRealReference: true, image: IMAGES.house2 },
  { slug: "marina-gate", name: "Marina Gate", developerId: "dev-select-group", communityId: "com-dubai-marina", description: "Waterfront residential towers in Dubai Marina. Reference entry — no specifications claimed.", status: "completed", location: [55.1475, 25.0862], propertyTypes: ["apartment", "penthouse"], isRealReference: true, image: IMAGES.marina },
  { slug: "the-opus", name: "The Opus", developerId: "dev-omniyat", communityId: "com-business-bay", description: "Mixed-use building in Business Bay designed by Zaha Hadid Architects. Reference entry.", status: "completed", location: [55.2697, 25.1893], propertyTypes: ["commercial"], isRealReference: true, image: IMAGES.tower2 },
  { slug: "sobha-hartland", name: "Sobha Hartland", developerId: "dev-sobha-realty", communityId: "com-meydan", description: "Master community in Mohammed Bin Rashid City. Reference entry — phases vary in status.", status: "master-community", location: [55.312, 25.178], propertyTypes: ["villa", "townhouse", "apartment"], isRealReference: true, image: IMAGES.tower1 },
  { slug: "arabian-ranches-master", name: "Arabian Ranches", developerId: "dev-emaar", communityId: "com-arabian-ranches", description: "Established villa community. Reference entry.", status: "master-community", location: [55.27, 25.055], propertyTypes: ["villa", "townhouse"], isRealReference: true, image: IMAGES.house3 },
];

export const PROJECTS_REAL: Project[] = REAL_PROJECTS.map((p) => ({
  ...p,
  id: `prj-${p.slug}`,
  image: p.image ?? IMAGES.skyline,
  statusVerification: "indicative",
  dataSourceId: "src-editorial",
  verification: "indicative",
  updatedAt: UPDATED,
  isDemo: false,
}));

export const DATA_SOURCES: DataSource[] = [
  { id: "src-dld-transactions", name: "Dubai Land Department — Registered transactions", kind: "official", description: "Registered sale and mortgage transactions. Access via DLD Open Data / Dubai Pulse or an authorised data agreement. Not connected in this build.", url: "https://dubailand.gov.ae", licence: "Subject to DLD terms of use", status: "requires-agreement", lastUpdated: "—" },
  { id: "src-ejari", name: "DLD / RERA — Ejari rental contracts & Rental Index", kind: "official", description: "Registered rental contracts and the official RERA Rental Index. Requires authorised access.", url: "https://dubailand.gov.ae", licence: "Subject to DLD terms of use", status: "requires-agreement", lastUpdated: "—" },
  { id: "src-dubai-rest", name: "Dubai REST (DLD) — integration", kind: "official", description: "DLD's Dubai REST platform. Public APIs are not assumed to be available; integration requires an authorised agreement.", licence: "Authorised access only", status: "requires-agreement", lastUpdated: "—" },
  { id: "src-trakheesi", name: "DLD Trakheesi — Advertising permits", kind: "official", description: "Listing permit validation. Workflow supports manual permit entry and verification flags pending API access.", licence: "Authorised access only", status: "integration-ready", lastUpdated: "—" },
  { id: "src-osm", name: "OpenStreetMap contributors", kind: "open-data", description: "Base map tiles (via OpenFreeMap) and nearby-facility points of interest (via Overpass API).", url: "https://www.openstreetmap.org/copyright", licence: "ODbL 1.0 — attribution required", status: "active", lastUpdated: "Live" },
  { id: "src-platform-listings", name: "Platform listings (agent/admin uploaded)", kind: "platform", description: "Asking prices from listings published on this platform. Statistics derived from these are INDICATIVE asking-price data, never transaction prices.", licence: "Platform", status: "active", lastUpdated: "Live" },
  { id: "src-editorial", name: "Platform editorial (public information)", kind: "platform", description: "General descriptions compiled from publicly available information. Indicative; verify independently.", licence: "Platform", status: "active", lastUpdated: "2026-10-31" },
  { id: "src-demo", name: "DEMO dataset", kind: "demo", description: "Fictional buildings, listings, agents, prices and historical trends generated to demonstrate functionality. NOT real market data.", licence: "Demo only", status: "demo", lastUpdated: "2026-10-31" },
];

/** Curated fallback points of interest (used when the live OSM lookup is unavailable). Approximate coordinates. */
export const CURATED_POIS: POI[] = [
  { id: "p1", name: "Burj Khalifa", category: "landmark", location: [55.2744, 25.1972], source: "curated-demo" },
  { id: "p2", name: "The Dubai Mall", category: "mall", location: [55.2796, 25.1985], source: "curated-demo" },
  { id: "p3", name: "Burj Khalifa/Dubai Mall Metro", category: "metro", location: [55.2696, 25.2014], source: "curated-demo" },
  { id: "p4", name: "Business Bay Metro", category: "metro", location: [55.2603, 25.1912], source: "curated-demo" },
  { id: "p5", name: "Dubai Marina Mall", category: "mall", location: [55.1404, 25.0763], source: "curated-demo" },
  { id: "p6", name: "DMCC Metro", category: "metro", location: [55.1386, 25.071], source: "curated-demo" },
  { id: "p7", name: "Sobha Realty Metro (Dubai Marina)", category: "metro", location: [55.1475, 25.0806], source: "curated-demo" },
  { id: "p8", name: "JBR Beach", category: "beach", location: [55.134, 25.079], source: "curated-demo" },
  { id: "p9", name: "Atlantis The Palm", category: "landmark", location: [55.1171, 25.1304], source: "curated-demo" },
  { id: "p10", name: "Nakheel Mall", category: "mall", location: [55.1412, 25.1125], source: "curated-demo" },
  { id: "p11", name: "Dubai Hills Mall", category: "mall", location: [55.2387, 25.1018], source: "curated-demo" },
  { id: "p12", name: "King's College Hospital Dubai Hills", category: "hospital", location: [55.247, 25.104], source: "curated-demo" },
  { id: "p13", name: "Mall of the Emirates", category: "mall", location: [55.2006, 25.1181], source: "curated-demo" },
  { id: "p14", name: "Circle Mall (JVC)", category: "mall", location: [55.219, 25.061], source: "curated-demo" },
  { id: "p15", name: "Al Maktoum International Airport (DWC)", category: "airport", location: [55.1614, 24.896], source: "curated-demo" },
  { id: "p16", name: "Expo 2020 Metro", category: "metro", location: [55.1455, 24.963], source: "curated-demo" },
  { id: "p17", name: "Expo City Dubai", category: "landmark", location: [55.148, 24.9634], source: "curated-demo" },
  { id: "p18", name: "Al Furjan Metro", category: "metro", location: [55.15, 25.03], source: "curated-demo" },
  { id: "p19", name: "Dubai International Airport (DXB)", category: "airport", location: [55.3657, 25.2532], source: "curated-demo" },
  { id: "p20", name: "Meydan Racecourse", category: "landmark", location: [55.302, 25.158], source: "curated-demo" },
  { id: "p21", name: "Dubai Creek Harbour Marina", category: "landmark", location: [55.348, 25.201], source: "curated-demo" },
  { id: "p22", name: "Dragon Mart", category: "mall", location: [55.416, 25.173], source: "curated-demo" },
  { id: "p23", name: "Dubai Autodrome", category: "landmark", location: [55.239, 25.048], source: "curated-demo" },
  { id: "p24", name: "Dubai Silicon Oasis HQ", category: "landmark", location: [55.38, 25.119], source: "curated-demo" },
  { id: "p25", name: "Mediclinic Parkview Hospital", category: "hospital", location: [55.255, 25.07], source: "curated-demo" },
  { id: "p26", name: "Dubai Water Canal Boardwalk", category: "park", location: [55.255, 25.188], source: "curated-demo" },
  { id: "p27", name: "Dubai Hills Park", category: "park", location: [55.25, 25.115], source: "curated-demo" },
  { id: "p28", name: "Kite Beach", category: "beach", location: [55.19, 25.16], source: "curated-demo" },
];
