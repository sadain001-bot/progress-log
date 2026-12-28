import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clientIp, clean } from "@/lib/server/security";
import { buildProperty } from "@/lib/server/admin";

const Body = z.object({
  id: z.string().max(40), decision: z.enum(["approve", "reject"]), note: z.string().max(500).transform(clean).optional(),
  agentId: z.string().max(40).optional(), buildingSlug: z.string().max(160).optional(), permitNumber: z.string().max(40).optional(), publish: z.boolean().default(false),
});

export const PATCH = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 60);
  const s = await requirePermission("submissions.review");
  const b = await parseJson(req, Body);
  const sub = db().submissions.find((x) => x.id === b.id);
  if (!sub) throw new HttpError(404, "Not found");
  if (sub.status !== "pending") throw new HttpError(409, `Already ${sub.status}`);
  if (b.decision === "reject") {
    if (!b.note) throw new HttpError(422, "A rejection reason is required");
    mutate(() => { sub.status = "rejected"; sub.reviewNote = b.note; sub.reviewedBy = s.email; });
    audit({ id: s.uid, email: s.email }, "submission.reject", "submission", sub.id, b.note, clientIp(req));
    return NextResponse.json({ ok: true });
  }
  const c = db().communities.find((x) => x.id === sub.communityId)!;
  const permit = b.permitNumber || sub.permitNumber;
  const { property, errors } = buildProperty({
    title: `${sub.bedrooms === 0 ? "Studio" : `${sub.bedrooms}-Bed`} ${sub.propertyType} ${sub.transaction === "sale" ? "for Sale" : "for Rent"} in ${sub.buildingName || c.name}`,
    description: sub.description, transaction: sub.transaction, propertyType: sub.propertyType, completion: "ready", price: sub.price, bedrooms: sub.bedrooms,
    bathrooms: sub.bathrooms, sizeSqft: sub.sizeSqft, furnishing: "unfurnished", communitySlug: c.slug, buildingSlug: b.buildingSlug ?? "", agentId: b.agentId ?? "agt-1",
    parkingSpaces: 1, permitNumber: permit, permitVerified: false, images: sub.images, status: b.publish && permit ? "published" : "pending", isDemo: false,
  });
  if (!property) return NextResponse.json({ error: "Cannot approve", issues: errors.map((m) => ({ path: "", message: m })) }, { status: 422 });
  mutate((st) => { st.properties.unshift(property); sub.status = "approved"; sub.reviewedBy = s.email; sub.reviewNote = b.note; sub.publishedPropertyId = property.id; });
  audit({ id: s.uid, email: s.email }, "submission.approve", "submission", sub.id, `→ ${property.id} (${property.status})`, clientIp(req));
  return NextResponse.json({ ok: true, propertyId: property.id, status: property.status });
});
