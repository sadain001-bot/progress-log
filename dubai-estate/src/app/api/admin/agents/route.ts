import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit, newId } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clientIp, clean } from "@/lib/server/security";

const Create = z.object({ name: z.string().min(2).max(80).transform(clean), agencyId: z.string().max(40), phone: z.string().regex(/^\+?[0-9 ]{7,20}$/), email: z.string().email(), brn: z.string().min(3).max(30).transform(clean), languages: z.string().max(120).transform(clean) });
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 30);
  const s = await requirePermission("agents.manage");
  const b = await parseJson(req, Create);
  if (!db().agencies.some((a) => a.id === b.agencyId)) throw new HttpError(422, "Unknown agency");
  if (db().agents.some((a) => a.brn === b.brn)) throw new HttpError(409, "An agent with this BRN already exists");
  const id = newId("agt");
  mutate((st) => st.agents.push({ id, name: b.name, agencyId: b.agencyId, phone: b.phone, whatsapp: b.phone.replace(/\D/g, ""), email: b.email, brn: b.brn, languages: b.languages.split(",").map((x) => x.trim()).filter(Boolean), isDemo: false, active: true }));
  audit({ id: s.uid, email: s.email }, "agent.create", "agent", id, b.brn, clientIp(req));
  return NextResponse.json({ ok: true, id });
});
const Patch = z.object({ id: z.string().max(40), active: z.boolean() });
export const PATCH = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 30);
  const s = await requirePermission("agents.manage");
  const b = await parseJson(req, Patch);
  const a = db().agents.find((x) => x.id === b.id);
  if (!a) throw new HttpError(404, "Not found");
  mutate(() => { a.active = b.active; });
  audit({ id: s.uid, email: s.email }, b.active ? "agent.activate" : "agent.deactivate", "agent", a.id, undefined, clientIp(req));
  return NextResponse.json({ ok: true });
});
