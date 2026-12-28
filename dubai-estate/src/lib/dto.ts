import type { Property } from "./types";

export interface CardDTO {
  id: string; title: string; price: number; tx: "sale" | "rent"; beds: number; baths: number; size: number; psf: number;
  type: string; completion: string; image?: string; community: string; communitySlug: string; building?: string; buildingSlug?: string;
  listedAt: string; isDemo: boolean; priceDrop: boolean; furnishing: string; handover?: string; location: [number, number];
}

export function toCard(p: Property, lookup: { community: (id: string) => { name: string; slug: string } | undefined; building: (id?: string) => { name: string; slug: string } | undefined }): CardDTO {
  const c = lookup.community(p.communityId);
  const b = lookup.building(p.buildingId);
  const hist = p.priceHistory;
  return {
    id: p.id, title: p.title, price: p.price, tx: p.transaction, beds: p.bedrooms, baths: p.bathrooms, size: p.sizeSqft,
    psf: p.price / p.sizeSqft, type: p.propertyType, completion: p.completion, image: p.images[0],
    community: c?.name ?? "", communitySlug: c?.slug ?? "", building: b?.name, buildingSlug: b?.slug,
    listedAt: p.listedAt, isDemo: p.isDemo, priceDrop: hist.length > 1 && hist[hist.length - 1].price < hist[0].price,
    furnishing: p.furnishing, handover: p.handoverDate, location: p.location,
  };
}
