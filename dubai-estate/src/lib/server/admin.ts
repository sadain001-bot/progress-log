import { z } from "zod";
import type { Property } from "../types";
import { db } from "./store";
import { clean } from "./security";

export const PropertyInput = z.object({
  title: z.string().min(5).max(160).transform(clean),
  description: z.string().min(10).max(5000).transform(clean),
  transaction: z.enum(["sale", "rent"]),
  propertyType: z.enum(["apartment", "villa", "townhouse", "penthouse", "commercial", "studio"]),
  completion: z.enum(["ready", "off-plan"]),
  price: z.coerce.number().positive().max(1e9),
  bedrooms: z.coerce.number().int().min(0).max(10),
  bathrooms: z.coerce.number().int().min(1).max(12),
  sizeSqft: z.coerce.number().min(100).max(200000),
  furnishing: z.enum(["furnished", "unfurnished", "semi-furnished"]),
  communitySlug: z.string().max(80),
  buildingSlug: z.string().max(160).optional().or(z.literal("")),
  agentId: z.string().max(40),
  floor: z.coerce.number().int().min(0).max(200).optional(),
  view: z.string().max(60).optional(),
  parkingSpaces: z.coerce.number().int().min(0).max(10).default(1),
  permitNumber: z.string().max(40).optional(),
  permitVerified: z.coerce.boolean().default(false),
  images: z.array(z.string().max(300)).max(20).default([]),
  status: z.enum(["published", "pending", "archived", "draft"]).default("pending"),
  isDemo: z.coerce.boolean().default(false),
});
export type PropertyInputT = z.infer<typeof PropertyInput>;

/** Validate references, detect duplicates, build a Property. Returns errors instead of throwing (used by CSV import). */
export function buildProperty(i: PropertyInputT, existingId?: string): { property?: Property; errors: string[] } {
  const s = db();
  const errors: string[] = [];
  const c = s.communities.find((x) => x.slug === i.communitySlug);
  if (!c) errors.push(`Unknown community "${i.communitySlug}"`);
  const b = i.buildingSlug ? s.buildings.find((x) => x.slug === i.buildingSlug) : undefined;
  if (i.buildingSlug && !b) errors.push(`Unknown building "${i.buildingSlug}"`);
  if (b && c && b.communityId !== c.id) errors.push("Building is not in the selected community");
  if (!s.agents.some((a) => a.id === i.agentId && a.active)) errors.push(`Unknown or inactive agent "${i.agentId}"`);
  if (i.status === "published" && !i.permitNumber && !i.isDemo) errors.push("A DLD advertising permit number is required to publish");
  if (i.transaction === "rent" && i.completion === "off-plan") errors.push("Off-plan units cannot be listed for rent");
  const psf = i.price / i.sizeSqft;
  if (i.transaction === "sale" && (psf < 200 || psf > 15000)) errors.push(`Price per sq ft AED ${Math.round(psf)} is outside plausible range (200–15,000) — check price/size`);
  if (i.transaction === "rent" && (psf < 15 || psf > 1000)) errors.push(`Rent per sq ft AED ${Math.round(psf)} outside plausible range (15–1,000)`);
  const dup = s.properties.find((p) => p.id !== existingId && p.status !== "archived" && p.transaction === i.transaction && p.communityId === c?.id && (p.buildingId ?? "") === (b?.id ?? "") && p.bedrooms === i.bedrooms && Math.abs(p.sizeSqft - i.sizeSqft) / i.sizeSqft < 0.02 && (i.permitNumber ? p.permitNumber === i.permitNumber : Math.abs(p.price - i.price) / i.price < 0.02));
  if (dup) errors.push(`Possible duplicate of ${dup.id}`);
  if (errors.length) return { errors };
  const now = new Date().toISOString();
  const prev = existingId ? s.properties.find((p) => p.id === existingId) : undefined;
  const id = existingId ?? `DXB-${i.transaction === "sale" ? "S" : "R"}-${Math.floor(30000 + Math.random() * 60000)}`;
  const priceHistory = prev ? (prev.price !== i.price ? [...prev.priceHistory, { date: now, price: i.price }] : prev.priceHistory) : [{ date: now, price: i.price }];
  return {
    errors: [],
    property: {
      ...(prev ?? {}),
      id, title: i.title, description: i.description, transaction: i.transaction, propertyType: i.propertyType, completion: i.completion, status: i.status,
      price: i.price, bedrooms: i.bedrooms, bathrooms: i.bathrooms, sizeSqft: i.sizeSqft, furnishing: i.furnishing, floor: i.floor, view: i.view,
      parkingSpaces: i.parkingSpaces, condition: prev?.condition ?? "good", communityId: c!.id, buildingId: b?.id, developerId: b?.developerId,
      agentId: i.agentId, location: b?.location ?? c!.center, images: i.images.length ? i.images : prev?.images ?? [], features: prev?.features ?? [],
      permitNumber: i.permitNumber, permitVerified: i.permitVerified, listedAt: prev?.listedAt ?? now, priceHistory, views: prev?.views ?? 0,
      dataSourceId: prev?.dataSourceId ?? "src-platform-listings", verification: i.isDemo ? "demo" : i.permitVerified ? "verified" : "indicative", updatedAt: now, isDemo: i.isDemo,
    } as Property,
  };
}

export const CSV_COLUMNS = ["title", "description", "transaction", "propertyType", "completion", "price", "bedrooms", "bathrooms", "sizeSqft", "furnishing", "communitySlug", "buildingSlug", "agentId", "floor", "view", "parkingSpaces", "permitNumber", "status"] as const;

export function toCsv(rows: Property[]): string {
  const s = db();
  // esc() neutralises CSV/formula injection and quotes as needed
  const esc = (v: unknown) => { let t = v === undefined || v === null ? "" : String(v); if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const head = ["id", ...CSV_COLUMNS, "isDemo", "updatedAt"];
  const lines = rows.map((p) => [p.id, p.title, p.description, p.transaction, p.propertyType, p.completion, p.price, p.bedrooms, p.bathrooms, p.sizeSqft, p.furnishing, s.communities.find((c) => c.id === p.communityId)?.slug, s.buildings.find((b) => b.id === p.buildingId)?.slug ?? "", p.agentId, p.floor ?? "", p.view ?? "", p.parkingSpaces, p.permitNumber ?? "", p.status, p.isDemo, p.updatedAt].map(esc).join(","));
  return [head.join(","), ...lines].join("\n");
}
