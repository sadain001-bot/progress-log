/**
 * Core domain model. Mirrors db/schema.sql (PostgreSQL + PostGIS).
 * Every record carries provenance (dataSourceId + verification + updatedAt)
 * so the UI can always distinguish verified, indicative, estimated and demo data.
 */

export type Verification =
  | "verified" // confirmed against an official/licensed source (e.g. DLD registered)
  | "indicative" // derived from live asking prices on the platform
  | "estimated" // modelled / calculated by the platform
  | "demo" // fictional sample data for demonstration only
  | "unavailable"; // no reliable data held

export type TransactionType = "sale" | "rent";
export type PropertyType = "apartment" | "villa" | "townhouse" | "penthouse" | "commercial" | "studio";
export type CompletionStatus = "ready" | "off-plan";
export type Furnishing = "furnished" | "unfurnished" | "semi-furnished";
export type ListingStatus = "published" | "pending" | "archived" | "rejected" | "draft";

export type Role = "super_admin" | "admin" | "property_manager" | "agent" | "content_manager" | "user";

export interface Provenance {
  dataSourceId: string;
  verification: Verification;
  updatedAt: string;
  isDemo: boolean;
}

export type LngLat = [number, number];

export interface Community extends Provenance {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  center: LngLat;
  boundary: LngLat[];
  boundaryVerification: Verification;
  characteristics: string[];
  majorRoads: string[];
  connectivity: string[];
  transport: string[];
  lifestyle: "family" | "urban" | "waterfront" | "affordable" | "luxury" | "emerging";
  featured: boolean;
  investment: { rentalDemand: "high" | "moderate" | "emerging"; highlights: string[]; risks: string[] };
  image: string;
}

export interface Developer extends Provenance {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  founded?: string;
  headquarters?: string;
  website?: string;
  areas: string[];
  isFictional: boolean;
  partnership: "none" | "official";
  logoColor: string;
}

export interface Project extends Provenance {
  id: string;
  slug: string;
  name: string;
  developerId: string;
  communityId: string;
  description: string;
  status: "completed" | "under-construction" | "launched" | "master-community";
  statusVerification: Verification;
  handoverYear?: number;
  location: LngLat;
  propertyTypes: PropertyType[];
  isRealReference: boolean;
  image: string;
}

export interface Building extends Provenance {
  id: string;
  slug: string;
  name: string;
  communityId: string;
  projectId?: string;
  developerId: string;
  location: LngLat;
  locationVerification: Verification;
  buildingType: "residential-tower" | "mid-rise" | "villa-cluster" | "townhouse-cluster" | "mixed-use" | "commercial-tower";
  completionStatus: CompletionStatus;
  completionYear?: number;
  floors?: number;
  unitsTotal?: number;
  description: string;
  amenities: string[];
  parking: string;
  serviceChargePerSqft?: number;
  serviceChargeVerification: Verification;
  transport: string[];
  landmarks: string[];
  images: string[];
}

export interface Agency { id: string; name: string; orn: string; isDemo: boolean }

export interface Agent {
  id: string;
  name: string;
  agencyId: string;
  phone: string;
  whatsapp: string;
  email: string;
  brn: string;
  languages: string[];
  photo?: string;
  isDemo: boolean;
  active: boolean;
}

export interface Property extends Provenance {
  id: string;
  title: string;
  description: string;
  transaction: TransactionType;
  propertyType: PropertyType;
  completion: CompletionStatus;
  status: ListingStatus;
  price: number; // AED; rent = annual
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number;
  furnishing: Furnishing;
  floor?: number;
  view?: string;
  parkingSpaces: number;
  condition: "new" | "excellent" | "good" | "needs-work";
  availableFrom?: string;
  handoverDate?: string;
  communityId: string;
  buildingId?: string;
  developerId?: string;
  agentId: string;
  location: LngLat;
  images: string[];
  floorPlan?: string;
  videoUrl?: string;
  features: string[];
  permitNumber?: string; // DLD Trakheesi advertising permit
  permitVerified: boolean;
  chequesAccepted?: number;
  listedAt: string;
  priceHistory: { date: string; price: number }[];
  views: number;
}

export interface MarketPoint { period: string; avgSalePsf: number; avgAnnualRent: number; avgSalePrice: number; grossYield: number }

export interface MarketSeries extends Provenance {
  id: string;
  scope: "community" | "building" | "city";
  scopeId: string;
  basis: "asking" | "transaction";
  points: MarketPoint[];
}

export interface DataSource {
  id: string;
  name: string;
  kind: "official" | "licensed" | "platform" | "open-data" | "demo";
  description: string;
  url?: string;
  licence: string;
  status: "active" | "integration-ready" | "requires-agreement" | "demo";
  lastUpdated: string;
}

export type POICategory = "school" | "hospital" | "clinic" | "mall" | "supermarket" | "restaurant" | "metro" | "bus" | "airport" | "park" | "beach" | "landmark";

export interface POI { id: string; name: string; category: POICategory; location: LngLat; source: "osm" | "curated-demo" }

export interface User { id: string; name: string; email: string; passwordHash: string; role: Role; createdAt: string; active: boolean; agentId?: string }

export interface Enquiry {
  id: string;
  propertyId?: string;
  buildingId?: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  type: "enquiry" | "viewing" | "callback";
  preferredDate?: string;
  status: "new" | "contacted" | "closed";
  createdAt: string;
  userId?: string;
}

export interface Submission {
  id: string;
  createdAt: string;
  status: "pending" | "approved" | "rejected";
  reviewNote?: string;
  reviewedBy?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  transaction: TransactionType;
  propertyType: PropertyType;
  communityId: string;
  buildingName?: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  sizeSqft: number;
  description: string;
  permitNumber?: string;
  titleDeedRef?: string;
  images: string[];
  publishedPropertyId?: string;
}

export interface AuditLog { id: string; at: string; actorId: string; actorEmail: string; action: string; entity: string; entityId: string; detail?: string; ip?: string }

export interface ImportLog {
  id: string;
  at: string;
  actorEmail: string;
  entity: "properties";
  fileName: string;
  rowsTotal: number;
  rowsImported: number;
  rowsRejected: number;
  errors: { row: number; message: string }[];
  dataSourceId: string;
}

export interface SavedSearch { id: string; userId: string; name: string; query: Record<string, string>; createdAt: string; lastCheckedAt: string }

export interface Favourite { userId: string; kind: "property" | "building"; refId: string; createdAt: string }
