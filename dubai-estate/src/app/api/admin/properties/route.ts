import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { can } from "@/lib/rbac";
import { handler, parseJson, guardMutation, HttpError, clientIp } from "@/lib/server/security";
import { PropertyInput, buildProperty } from "@/lib/server/admin";

const fail = (errors: string[]) => NextResponse.json({ error: "Validation failed", issues: errors.map((m) => ({ path: "", message: m })) }, { status: 422 });

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 120);
  const s = await requirePermission("properties.own");
  const input = await parseJson(req, PropertyInput);
  if (!can(s.role, "properties.manage")) {
    const me = db().users.find((u) => u.id === s.uid);
    if (input.agentId !== me?.agentId) throw new HttpError(403, "Agents can only create their own listings");
    if (input.status === "published") input.status = "pending"; // agent listings always go through approval
  }
  const { property, errors } = buildProperty(input);
  if (!property) return fail(errors);
  mutate((st) => { st.properties.unshift(property); });
  audit({ id: s.uid, email: s.email }, "property.create", "property", property.id, `${property.status} ${property.price}`, clientIp(req));
  return NextResponse.json({ ok: true, id: property.id });
});

const Patch = z.object({
  id: z.string().max(40),
  action: z.enum(["update", "status", "price"]),
  status: z.enum(["published", "pending", "archived", "rejected", "draft"]).optional(),
  price: z.number().positive().max(1e9).optional(),
  data: PropertyInput.optional(),
});

export const PATCH = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 120);
  const s = await requirePermission("properties.own");
  const b = await parseJson(req, Patch);
  const p = db().properties.find((x) => x.id === b.id);
  if (!p) throw new HttpError(404, "Not found");
  const me = db().users.find((u) => u.id === s.uid);
  const manage = can(s.role, "properties.manage");
  if (!manage && p.agentId !== me?.agentId) throw new HttpError(403, "You can only edit your own listings");
  if (b.action === "status") {
    if (!b.status) throw new HttpError(422, "status required");
    if (b.status === "published" && !manage) throw new HttpError(403, "Publishing requires approval by a property manager or admin");
    if (b.status === "published" && !p.permitNumber && !p.isDemo) throw new HttpError(422, "A DLD advertising permit number is required to publish");
    mutate(() => { p.status = b.status!; p.updatedAt = new Date().toISOString(); });
    audit({ id: s.uid, email: s.email }, `property.status.${b.status}`, "property", p.id, undefined, clientIp(req));
  } else if (b.action === "price") {
    if (!b.price) throw new HttpError(422, "price required");
    const old = p.price;
    mutate(() => { p.price = b.price!; p.priceHistory.push({ date: new Date().toISOString(), price: b.price! }); p.updatedAt = new Date().toISOString(); });
    audit({ id: s.uid, email: s.email }, "property.price", "property", p.id, `${old} → ${b.price}`, clientIp(req));
  } else {
    if (!b.data) throw new HttpError(422, "data required");
    if (!manage && b.data.status === "published") b.data.status = "pending";
    const { property, errors } = buildProperty(b.data, p.id);
    if (!property) return fail(errors);
    mutate((st) => { st.properties[st.properties.findIndex((x) => x.id === p.id)] = property; });
    audit({ id: s.uid, email: s.email }, "property.update", "property", p.id, undefined, clientIp(req));
  }
  return NextResponse.json({ ok: true });
});

export const DELETE = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 60);
  const s = await requirePermission("properties.manage");
  if (s.role !== "super_admin" && s.role !== "admin") throw new HttpError(403, "Only admins can permanently delete listings — archive instead");
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!db().properties.some((p) => p.id === id)) throw new HttpError(404, "Not found");
  mutate((st) => { st.properties = st.properties.filter((p) => p.id !== id); st.favourites = st.favourites.filter((f) => f.refId !== id); });
  audit({ id: s.uid, email: s.email }, "property.delete", "property", id, undefined, clientIp(req));
  return NextResponse.json({ ok: true });
});
