import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { can } from "@/lib/rbac";
import { handler, parseJson, guardMutation, HttpError, clientIp } from "@/lib/server/security";

const Body = z.object({ id: z.string().max(40), status: z.enum(["new", "contacted", "closed"]) });
export const PATCH = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 120);
  const s = await requirePermission("enquiries.manage");
  const b = await parseJson(req, Body);
  const e = db().enquiries.find((x) => x.id === b.id);
  if (!e) throw new HttpError(404, "Not found");
  if (!can(s.role, "properties.manage")) {
    const me = db().users.find((u) => u.id === s.uid);
    const p = db().properties.find((x) => x.id === e.propertyId);
    if (!p || p.agentId !== me?.agentId) throw new HttpError(403, "Not your enquiry");
  }
  mutate(() => { e.status = b.status; });
  audit({ id: s.uid, email: s.email }, `enquiry.${b.status}`, "enquiry", e.id, undefined, clientIp(req));
  return NextResponse.json({ ok: true });
});
