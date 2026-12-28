import type { Community, LngLat } from "../types";
import { approxBoundary } from "./geo";

export const IMAGES = {
  skyline: "photo-1512453979798-5ea266f8880c",
  marina: "photo-1518684079-3c830dcef090",
  downtown: "photo-1546412414-e1885259563a",
  dubai2: "photo-1580674684081-7617fbf3d745",
  villa1: "photo-1613490493576-7fde63acd811",
  villa2: "photo-1580587771525-78b9dba3b914",
  house1: "photo-1600596542815-ffad4c1539a9",
  house2: "photo-1600585154340-be6161a56a0c",
  house3: "photo-1564013799919-ab600027ffc6",
  interior1: "photo-1502672260266-1c1ef2d93688",
  interior2: "photo-1522708323590-d24dbb6b0267",
  interior3: "photo-1560448204-e02f11c3d0e2",
  kitchen: "photo-1484154218962-a197022b5858",
  living: "photo-1493809842364-78817add7ffb",
  bedroom: "photo-1505691938895-1758d7feb511",
  tower1: "photo-1545324418-cc1a3fa10c00",
  tower2: "photo-1486406146926-c627a92ad1ab",
  office: "photo-1497366216548-37526070297c",
};

const UPDATED = "2026-10-31";

interface Seed {
  slug: string;
  name: string;
  center: LngLat;
  shape: [number, number, number];
  tagline: string;
  description: string;
  lifestyle: Community["lifestyle"];
  characteristics: string[];
  majorRoads: string[];
  connectivity: string[];
  transport: string[];
  demand: Community["investment"]["rentalDemand"];
  highlights: string[];
  risks: string[];
  image: string;
}

/**
 * Community centres use real geographical coordinates (approximate centroid).
 * Boundaries are APPROXIMATE outlines, labelled as such in the UI.
 * Descriptions are general editorial overviews, not verified statistics.
 */
const SEEDS: Seed[] = [
  { slug: "downtown-dubai", name: "Downtown Dubai", center: [55.2744, 25.1952], shape: [1.3, 1.1, 20], tagline: "The city's landmark core around Burj Khalifa and The Dubai Mall.", description: "Downtown Dubai is a mixed-use district master-planned around Burj Khalifa, The Dubai Mall and the Dubai Fountain. It combines high-rise residences, hotels, offices and retail along Mohammed Bin Rashid Boulevard, and is one of the most recognised addresses in the city.", lifestyle: "luxury", characteristics: ["High-rise apartments", "Landmark views", "Walkable boulevard", "Short-term rental demand"], majorRoads: ["Sheikh Zayed Road (E11)", "Al Khail Road (E44)", "Financial Centre Road"], connectivity: ["DIFC adjacent", "Business Bay adjacent", "~15 min to DXB airport (traffic dependent)"], transport: ["Metro Red Line – Burj Khalifa/Dubai Mall station", "Bus routes on Financial Centre Road"], demand: "high", highlights: ["Strong tourism and holiday-home demand", "Deep resale market and liquidity", "Prime brand recognition"], risks: ["Higher entry prices compress gross yields", "Service charges typically above city average", "Holiday-home income is seasonal and requires DET permits"], image: IMAGES.downtown },
  { slug: "dubai-marina", name: "Dubai Marina", center: [55.1403, 25.0805], shape: [1.1, 1.8, -35], tagline: "Waterfront towers along a 3 km man-made canal.", description: "Dubai Marina is a waterfront community built around a man-made marina canal lined with residential towers, a promenade (Marina Walk) and leisure venues. It sits next to Jumeirah Beach Residence (JBR) and Jumeirah Lake Towers (JLT).", lifestyle: "waterfront", characteristics: ["Waterfront living", "High-rise towers", "Marina Walk promenade", "Beach access via JBR"], majorRoads: ["Sheikh Zayed Road (E11)", "King Salman Bin Abdulaziz Al Saud Street", "Al Sufouh Road"], connectivity: ["JLT and JBR adjacent", "Dubai Internet City ~10 min", "Al Maktoum Intl (DWC) ~30 min"], transport: ["Metro Red Line – DMCC and Sobha Realty stations", "Dubai Tram", "Water taxi / ferry"], demand: "high", highlights: ["Consistent tenant demand from professionals", "Tram + metro connectivity", "Established resale market"], risks: ["Older towers may carry higher maintenance costs", "Congestion at peak hours", "Supply of competing waterfront stock"], image: IMAGES.marina },
  { slug: "business-bay", name: "Business Bay", center: [55.265, 25.1865], shape: [1.6, 0.9, 10], tagline: "Mixed-use towers along the Dubai Water Canal.", description: "Business Bay is a central business and residential district along the Dubai Water Canal, next to Downtown Dubai. It contains a mix of office towers, hotels and residential buildings with canal and skyline views.", lifestyle: "urban", characteristics: ["Office and residential mix", "Canal-front promenade", "Downtown adjacent", "Young professional tenant base"], majorRoads: ["Sheikh Zayed Road (E11)", "Al Khail Road (E44)", "Al Asayel Street"], connectivity: ["Downtown Dubai adjacent", "DIFC ~10 min", "DXB ~15–20 min"], transport: ["Metro Red Line – Business Bay station", "Bus routes", "Canal water taxi"], demand: "high", highlights: ["Central location close to employment hubs", "Lower entry price than Downtown", "Active off-plan pipeline"], risks: ["Large off-plan supply may pressure rents on handover", "Construction activity in parts of the district", "Variable build quality between projects"], image: IMAGES.tower2 },
  { slug: "jumeirah-village-circle", name: "Jumeirah Village Circle", center: [55.2095, 25.06], shape: [1.25, 1.25, 0], tagline: "A mid-rise family community popular with yield-focused investors.", description: "Jumeirah Village Circle (JVC) is a circular, mostly mid-rise residential community with apartments, townhouses and villas, parks and neighbourhood retail. It is known for relatively accessible entry prices.", lifestyle: "affordable", characteristics: ["Mid-rise apartments", "Townhouses and villas", "Community parks", "Value-oriented pricing"], majorRoads: ["Al Khail Road (E44)", "Sheikh Mohammed Bin Zayed Road (E311)", "Hessa Street"], connectivity: ["Dubai Hills ~10 min", "Dubai Marina ~15 min", "Circle Mall within community"], transport: ["Bus routes to nearby metro stations", "No direct metro station (car-dependent)"], demand: "high", highlights: ["Among the higher gross yields for apartments", "Broad tenant pool", "Many developers active"], risks: ["Significant ongoing supply", "Limited public transport", "Quality varies widely between buildings"], image: IMAGES.interior2 },
  { slug: "dubai-south", name: "Dubai South", center: [55.17, 24.88], shape: [3.2, 2.4, 25], tagline: "An emerging master-planned city around Al Maktoum International Airport.", description: "Dubai South is a large master-planned district in the south of Dubai surrounding Al Maktoum International Airport (DWC) and close to Expo City Dubai. It includes residential, logistics, aviation and commercial zones and is positioned as a long-term growth area.", lifestyle: "emerging", characteristics: ["Master-planned city", "Airport-linked economy", "Townhouses and mid-rise apartments", "Long-term growth corridor"], majorRoads: ["Sheikh Mohammed Bin Zayed Road (E311)", "Emirates Road (E611)", "Expo Road"], connectivity: ["Al Maktoum Intl (DWC) within district", "Expo City Dubai ~10 min", "Dubai Marina ~25–30 min"], transport: ["Metro Route 2020 – Expo 2020 station (nearby)", "Bus routes", "Car-dependent within much of the district"], demand: "emerging", highlights: ["Lower entry prices", "Exposure to airport expansion plans", "Newer stock"], risks: ["Infrastructure and amenities still maturing", "Longer commute to central Dubai", "Capital growth depends on delivery of long-term plans"], image: IMAGES.dubai2 },
  { slug: "dubai-hills-estate", name: "Dubai Hills Estate", center: [55.245, 25.11], shape: [2.2, 1.6, -15], tagline: "A green master community with golf course, villas and Dubai Hills Mall.", description: "Dubai Hills Estate is a master-planned community within Mohammed Bin Rashid City, featuring an 18-hole golf course, villas, townhouses and apartment buildings, parks and Dubai Hills Mall.", lifestyle: "family", characteristics: ["Golf course community", "Villas and apartments", "Parks and cycling tracks", "Schools and hospital nearby"], majorRoads: ["Al Khail Road (E44)", "Umm Suqeim Street", "Sheikh Mohammed Bin Zayed Road (E311)"], connectivity: ["Downtown ~15 min", "Dubai Marina ~20 min", "Mall of the Emirates ~10 min"], transport: ["Bus routes", "No direct metro station (planned extensions subject to RTA)"], demand: "high", highlights: ["Strong family tenant demand", "Well-developed community amenities", "Prime master developer"], risks: ["Premium pricing", "Villa yields typically lower than apartments", "Large future supply within the master plan"], image: IMAGES.villa1 },
  { slug: "palm-jumeirah", name: "Palm Jumeirah", center: [55.139, 25.1124], shape: [2.6, 1.3, 50], tagline: "The iconic palm-shaped island of beachfront villas and residences.", description: "Palm Jumeirah is a palm-shaped artificial island with beachfront villas on the fronds, apartment buildings along the trunk and resort hotels on the crescent, including Atlantis The Palm.", lifestyle: "luxury", characteristics: ["Beachfront living", "Signature villas", "Resort hotels", "Ultra-prime segment"], majorRoads: ["Palm Jumeirah Road", "Sheikh Zayed Road (E11) via Al Sufouh"], connectivity: ["Dubai Marina ~10 min", "Downtown ~25 min"], transport: ["Palm Monorail", "Bus routes", "Taxi"], demand: "high", highlights: ["Ultra-prime global demand", "Limited land supply", "Strong holiday-home market"], risks: ["High entry price and lower gross yields", "Prime prices sensitive to global wealth flows", "High service charges"], image: IMAGES.villa2 },
  { slug: "al-furjan", name: "Al Furjan", center: [55.146, 25.028], shape: [1.4, 1.2, 0], tagline: "Villas, townhouses and low-rise apartments near Expo Road.", description: "Al Furjan is a residential community between Sheikh Zayed Road and Sheikh Mohammed Bin Zayed Road with villas, townhouses and low-rise apartment buildings, and its own metro station on the Route 2020 line.", lifestyle: "family", characteristics: ["Townhouses and villas", "Low-rise apartments", "Metro access", "Community retail"], majorRoads: ["Sheikh Zayed Road (E11)", "Sheikh Mohammed Bin Zayed Road (E311)", "Expo Road"], connectivity: ["Dubai Marina ~15 min", "Expo City ~15 min"], transport: ["Metro Route 2020 – Al Furjan station", "Bus routes"], demand: "moderate", highlights: ["Metro connectivity", "Mid-market pricing", "Family appeal"], risks: ["Ongoing construction in some phases", "Competing supply in nearby communities"], image: IMAGES.house1 },
  { slug: "dubai-silicon-oasis", name: "Dubai Silicon Oasis", center: [55.383, 25.12], shape: [1.6, 1.4, 0], tagline: "A technology park and residential community with value pricing.", description: "Dubai Silicon Oasis (DSO) is an integrated free zone technology park with residential communities, schools and retail, located along Dubai–Al Ain Road.", lifestyle: "affordable", characteristics: ["Free zone technology park", "Apartments and villas", "Value pricing", "Universities and schools"], majorRoads: ["Dubai–Al Ain Road (E66)", "Sheikh Mohammed Bin Zayed Road (E311)"], connectivity: ["DXB ~20 min", "Downtown ~20 min", "Academic City adjacent"], transport: ["Bus routes", "No metro station (car-dependent)"], demand: "moderate", highlights: ["Low entry prices", "Steady tenant base from free-zone employers", "Relatively high gross yields"], risks: ["Lower capital appreciation historically than prime areas", "Car-dependent"], image: IMAGES.interior3 },
  { slug: "meydan", name: "Meydan", center: [55.302, 25.16], shape: [1.9, 1.3, 15], tagline: "Racecourse district within Mohammed Bin Rashid City.", description: "Meydan is a district around Meydan Racecourse within Mohammed Bin Rashid City, with a growing mix of apartments, townhouses and villas, and close proximity to Downtown Dubai and Ras Al Khor.", lifestyle: "urban", characteristics: ["Racecourse district", "New-build apartments", "Villas and townhouses", "Close to Downtown"], majorRoads: ["Al Khail Road (E44)", "Meydan Road", "Ras Al Khor Road (E44)"], connectivity: ["Downtown ~10 min", "DXB ~15 min", "Business Bay ~10 min"], transport: ["Bus routes", "No direct metro station"], demand: "moderate", highlights: ["Central location", "Significant new-build stock", "Mix of price points"], risks: ["Large off-plan pipeline", "Amenities still developing in newer phases"], image: IMAGES.tower1 },
  { slug: "arabian-ranches", name: "Arabian Ranches", center: [55.27, 25.055], shape: [1.6, 1.4, 0], tagline: "An established villa community with golf and equestrian facilities.", description: "Arabian Ranches is an established gated villa and townhouse community off Sheikh Mohammed Bin Zayed Road, with a golf club, schools and community centres.", lifestyle: "family", characteristics: ["Gated villa community", "Golf club", "Mature landscaping", "Schools within community"], majorRoads: ["Sheikh Mohammed Bin Zayed Road (E311)", "Umm Suqeim Street"], connectivity: ["Dubai Hills ~10 min", "Motor City adjacent"], transport: ["Bus routes", "Car-dependent"], demand: "moderate", highlights: ["Established family community", "Limited new supply in original phases"], risks: ["Older villas may need upgrades", "Car-dependent location"], image: IMAGES.house3 },
  { slug: "damac-hills", name: "DAMAC Hills", center: [55.25, 25.025], shape: [1.7, 1.3, 0], tagline: "A golf-course community with villas, townhouses and apartments.", description: "DAMAC Hills is a master-planned community built around a championship golf course, with villas, townhouses and apartment buildings, located off Umm Suqeim Street / Hessa Street extension.", lifestyle: "family", characteristics: ["Golf course views", "Villas and apartments", "Parks and sports facilities"], majorRoads: ["Sheikh Mohammed Bin Zayed Road (E311)", "Umm Suqeim Street"], connectivity: ["Arabian Ranches adjacent", "Dubai Hills ~15 min"], transport: ["Bus routes", "Car-dependent"], demand: "moderate", highlights: ["Golf-course lifestyle at mid-market prices"], risks: ["Car-dependent", "Varied quality across phases"], image: IMAGES.house2 },
  { slug: "jumeirah-lake-towers", name: "Jumeirah Lake Towers", center: [55.145, 25.07], shape: [0.9, 1.1, -35], tagline: "Towers around artificial lakes, within the DMCC free zone.", description: "Jumeirah Lake Towers (JLT) is a cluster of residential and commercial towers arranged around artificial lakes, part of the DMCC free zone, across Sheikh Zayed Road from Dubai Marina.", lifestyle: "urban", characteristics: ["Residential and office towers", "Lakeside walkways", "Free zone employers", "Metro access"], majorRoads: ["Sheikh Zayed Road (E11)"], connectivity: ["Dubai Marina adjacent", "Dubai Internet City ~5 min"], transport: ["Metro Red Line – DMCC and JLT stations"], demand: "high", highlights: ["Metro access", "Lower prices than Marina", "Large employment base"], risks: ["Older towers", "Parking constraints in some clusters"], image: IMAGES.tower2 },
  { slug: "international-city", name: "International City", center: [55.408, 25.165], shape: [1.6, 1.3, 0], tagline: "A high-density, value-focused residential district.", description: "International City is a large residential district of low-rise buildings arranged in country-themed clusters, known for some of the most affordable rents in Dubai, near Dragon Mart.", lifestyle: "affordable", characteristics: ["Low-rise apartments", "Country-themed clusters", "Entry-level pricing"], majorRoads: ["Dubai–Hatta Road (E44)", "Emirates Road (E611)"], connectivity: ["Dragon Mart adjacent", "DXB ~15 min"], transport: ["Bus routes"], demand: "high", highlights: ["Very low entry prices", "High gross yields"], risks: ["Limited capital growth", "Building maintenance quality varies"], image: IMAGES.interior1 },
  { slug: "motor-city", name: "Motor City", center: [55.238, 25.045], shape: [1.1, 0.9, 0], tagline: "A motorsport-themed community with mid-rise apartments and villas.", description: "Motor City is a motorsport-themed development including the Dubai Autodrome, with mid-rise apartments (Uptown Motor City) and villa communities.", lifestyle: "family", characteristics: ["Low/mid-rise apartments", "Villas", "Dubai Autodrome"], majorRoads: ["Sheikh Mohammed Bin Zayed Road (E311)", "Hessa Street"], connectivity: ["Arabian Ranches adjacent", "JVC ~10 min"], transport: ["Bus routes", "Car-dependent"], demand: "moderate", highlights: ["Quiet community at mid-market prices"], risks: ["Car-dependent"], image: IMAGES.living },
  { slug: "dubai-creek-harbour", name: "Dubai Creek Harbour", center: [55.345, 25.2], shape: [1.5, 1.1, 30], tagline: "A waterfront master development by Ras Al Khor Wildlife Sanctuary.", description: "Dubai Creek Harbour is a waterfront master-planned development on the Dubai Creek, adjacent to the Ras Al Khor Wildlife Sanctuary, with predominantly new apartment towers.", lifestyle: "waterfront", characteristics: ["Waterfront towers", "Wildlife sanctuary views", "New-build stock"], majorRoads: ["Ras Al Khor Road (E44)", "Al Khail Road (E44)"], connectivity: ["Downtown ~15 min", "DXB ~10 min"], transport: ["Bus routes", "Metro Green Line – Creek station (nearby)"], demand: "moderate", highlights: ["Prime master developer", "Close to DXB and Downtown"], risks: ["Large phased supply", "Long-term master plan delivery risk"], image: IMAGES.skyline },
];

export const COMMUNITIES: Community[] = SEEDS.map((s) => ({
  id: `com-${s.slug}`,
  slug: s.slug,
  name: s.name,
  tagline: s.tagline,
  description: s.description,
  center: s.center,
  boundary: approxBoundary(s.center, s.shape[0], s.shape[1], s.shape[2]),
  boundaryVerification: "estimated",
  characteristics: s.characteristics,
  majorRoads: s.majorRoads,
  connectivity: s.connectivity,
  transport: s.transport,
  lifestyle: s.lifestyle,
  featured: true,
  investment: { rentalDemand: s.demand, highlights: s.highlights, risks: s.risks },
  image: s.image,
  dataSourceId: "src-editorial",
  verification: "indicative",
  updatedAt: UPDATED,
  isDemo: false,
}));

/** Demo market calibration per community (AED / sq ft). DEMO values — not real market data. */
export const DEMO_MARKET_BASE: Record<string, { salePsf: number; rentPsf: number; villa?: boolean }> = {
  "downtown-dubai": { salePsf: 2900, rentPsf: 190 },
  "dubai-marina": { salePsf: 2150, rentPsf: 150 },
  "business-bay": { salePsf: 2050, rentPsf: 145 },
  "jumeirah-village-circle": { salePsf: 1200, rentPsf: 95, villa: true },
  "dubai-south": { salePsf: 950, rentPsf: 72, villa: true },
  "dubai-hills-estate": { salePsf: 2300, rentPsf: 145, villa: true },
  "palm-jumeirah": { salePsf: 3800, rentPsf: 210, villa: true },
  "al-furjan": { salePsf: 1250, rentPsf: 90, villa: true },
  "dubai-silicon-oasis": { salePsf: 900, rentPsf: 72 },
  meydan: { salePsf: 1900, rentPsf: 130, villa: true },
  "arabian-ranches": { salePsf: 1500, rentPsf: 85, villa: true },
  "damac-hills": { salePsf: 1350, rentPsf: 88, villa: true },
  "jumeirah-lake-towers": { salePsf: 1450, rentPsf: 115 },
  "international-city": { salePsf: 700, rentPsf: 62 },
  "motor-city": { salePsf: 1150, rentPsf: 85, villa: true },
  "dubai-creek-harbour": { salePsf: 2200, rentPsf: 135 },
};
