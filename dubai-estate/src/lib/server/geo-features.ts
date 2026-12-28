import type { Building, Community, Property } from "../types";
import type { CommunityFeature, BuildingFeature, ListingFeature } from "@/components/map/MapCanvas";

export const communityFeature = (c: Community): CommunityFeature => ({
  type: "Feature", id: c.id, properties: { id: c.id, slug: c.slug, name: c.name, listings: 0, salePsf: null, avgRent: null, yield: null }, geometry: { type: "Polygon", coordinates: [c.boundary] },
});
export const buildingFeature = (b: Building, matches = 0): BuildingFeature => ({
  type: "Feature", id: b.id, properties: { id: b.id, slug: b.slug, name: b.name, communityId: b.communityId, matches, completion: b.completionStatus, buildingType: b.buildingType }, geometry: { type: "Point", coordinates: b.location },
});
export const listingFeature = (p: Property): ListingFeature => ({
  type: "Feature", id: p.id, properties: { id: p.id, price: p.price, tx: p.transaction, beds: p.bedrooms, type: p.propertyType, buildingId: p.buildingId ?? null, communityId: p.communityId }, geometry: { type: "Point", coordinates: p.location },
});
