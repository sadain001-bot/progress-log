import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clientIp } from "@/lib/server/security";

const Patch = z.object({ id: z.string().max(40), role: z.enum(["super_admin", "admin", "property_manager", "agent", "content_manager", "user"]).optional(), active: z.boolean().optional(), agentId: z.string().max(40).optional() });
export const PATCH = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 30);
  const s = await requirePermission("users.manage");
  const b = await parseJson(req, Patch);
  const u = db().users.find((x) => x.id === b.id);
  if (!u) throw new HttpError(404, "Not found");
  if (u.id === s.uid && ((b.role && b.role !== u.role) || b.active === false)) throw new HttpError(400, "You cannot change your own role or deactivate yourself (segregation of duties)");
  const supers = db().users.filter((x) => x.role === "super_admin" && x.active);
  if (u.role === "super_admin" && ((b.role && b.role !== "super_admin") || b.active === false) && supers.length <= 1) throw new HttpError(400, "At least one active Super Admin is required");
  if (b.role === "agent" && !(b.agentId ?? u.agentId)) throw new HttpError(422, "Link an agent profile when assigning the Agent role");
  const before = `${u.role}/${u.active}`;
  mutate(() => { if (b.role) u.role = b.role; if (b.active !== undefined) u.active = b.active; if (b.agentId) u.agentId = b.agentId; });
  audit({ id: s.uid, email: s.email }, "user.update", "user", u.id, `${before} → ${u.role}/${u.active}`, clientIp(req));
  return NextResponse.json({ ok: true });
});
