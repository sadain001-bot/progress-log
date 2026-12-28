import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clientIp, clean } from "@/lib/server/security";
import { approxBoundary } from "@/lib/data/geo";

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const lng = z.coerce.number().min(54.8).max(55.7);
const lat = z.coerce.number().min(24.6).max(25.45);
const Body = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("community"), name: z.string().min(2).max(80).transform(clean), tagline: z.string().max(200).transform(clean), description: z.string().max(3000).transform(clean), lng, lat, radiusKm: z.coerce.number().min(0.3).max(6).default(1.2) }),
  z.object({ kind: z.literal("developer"), name: z.string().min(2).max(80).transform(clean), description: z.string().max(2000).transform(clean), website: z.string().url().max(200).optional().or(z.literal("")) }),
  z.object({ kind: z.literal("building"), name: z.string().min(2).max(120).transform(clean), communitySlug: z.string().max(80), developerSlug: z.string().max(80), lng, lat, buildingType: z.enum(["residential-tower", "mid-rise", "villa-cluster", "townhouse-cluster", "mixed-use", "commercial-tower"]), completionStatus: z.enum(["ready", "off-plan"]), completionYear: z.coerce.number().int().min(1970).max(2040).optional(), floors: z.coerce.number().int().min(1).max(200).optional(), description: z.string().max(3000).transform(clean) }),
  z.object({ kind: z.literal("project"), name: z.string().min(2).max(120).transform(clean), communitySlug: z.string().max(80), developerSlug: z.string().max(80), status: z.enum(["completed", "under-construction", "launched", "master-community"]), handoverYear: z.coerce.number().int().min(1970).max(2040).optional(), description: z.string().max(3000).transform(clean) }),
]);

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 60);
  const s = await requirePermission("catalog.manage");
  const b = await parseJson(req, Body);
  const st = db();
  const prov = { dataSourceId: "src-editorial", verification: "indicative" as const, updatedAt: new Date().toISOString(), isDemo: false };
  const slug = slugify(b.name);
  let id = "";
  if (b.kind === "community") {
    if (st.communities.some((c) => c.slug === slug)) throw new HttpError(409, "Community already exists");
    id = `com-${slug}`;
    mutate((x) => {
      x.communities.push({ id, slug, name: b.name, tagline: b.tagline, description: b.description, center: [b.lng, b.lat], boundary: approxBoundary([b.lng, b.lat], b.radiusKm, b.radiusKm), boundaryVerification: "estimated", characteristics: [], majorRoads: [], connectivity: [], transport: [], lifestyle: "urban", featured: false, investment: { rentalDemand: "moderate", highlights: [], risks: [] }, image: "photo-1512453979798-5ea266f8880c", ...prov });
      x.marketSeries.push({ id: `ms-${slug}`, scope: "community", scopeId: id, basis: "asking", points: [], ...prov });
    });
  } else if (b.kind === "developer") {
    if (st.developers.some((d) => d.slug === slug)) throw new HttpError(409, "Developer already exists");
    id = `dev-${slug}`;
    mutate((x) => x.developers.push({ id, slug, name: b.name, shortName: b.name.split(" ")[0], description: b.description, website: b.website || undefined, areas: [], isFictional: false, partnership: "none", logoColor: "#334155", ...prov }));
  } else {
    const c = st.communities.find((x) => x.slug === b.communitySlug);
    const d = st.developers.find((x) => x.slug === b.developerSlug);
    if (!c || !d) throw new HttpError(422, "Unknown community or developer");
    if (b.kind === "building") {
      const bslug = `${slug}-${c.slug}`;
      // duplicate guard: same name in community, or another building within ~25 m
      if (st.buildings.some((x) => x.slug === bslug || (Math.abs(x.location[0] - b.lng) < 0.00025 && Math.abs(x.location[1] - b.lat) < 0.00025))) throw new HttpError(409, "A building with this name or location already exists");
      id = `bld-${bslug}`;
      mutate((x) => x.buildings.push({ id, slug: bslug, name: b.name, communityId: c.id, developerId: d.id, location: [b.lng, b.lat], locationVerification: "indicative", buildingType: b.buildingType, completionStatus: b.completionStatus, completionYear: b.completionYear, floors: b.floors, description: b.description, amenities: [], parking: "Not specified", serviceChargeVerification: "unavailable", transport: c.transport.slice(0, 2), landmarks: [], images: [], ...prov }));
    } else {
      if (st.projects.some((x) => x.slug === slug)) throw new HttpError(409, "Project already exists");
      id = `prj-${slug}`;
      mutate((x) => x.projects.push({ id, slug, name: b.name, developerId: d.id, communityId: c.id, description: b.description, status: b.status, statusVerification: "indicative", handoverYear: b.handoverYear, location: c.center, propertyTypes: ["apartment"], isRealReference: false, image: "photo-1512453979798-5ea266f8880c", ...prov }));
    }
  }
  audit({ id: s.uid, email: s.email }, `${b.kind}.create`, b.kind, id, b.name, clientIp(req));
  return NextResponse.json({ ok: true, id });
});
