import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, newId } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clean } from "@/lib/server/security";
import { notify } from "@/lib/server/notify";

const Body = z.object({
  propertyId: z.string().max(40).optional(),
  buildingId: z.string().max(160).optional(),
  name: z.string().min(2).max(80).transform(clean),
  email: z.string().email().max(160),
  phone: z.string().max(25).regex(/^[+0-9 ()-]*$/, "Invalid phone").optional().or(z.literal("")),
  message: z.string().min(5).max(2000).transform(clean),
  type: z.enum(["enquiry", "viewing", "callback"]),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  consent: z.literal(true, { error: "Please accept the privacy notice" }),
  website: z.string().max(0).optional().nullable(), // honeypot
});

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "enquiry", 6, 60_000);
  const b = await parseJson(req, Body);
  if (b.propertyId && !db().properties.some((p) => p.id === b.propertyId)) throw new HttpError(404, "Property not found");
  const s = await getSession();
  const e = mutate((st) => {
    const item = { id: newId("enq"), propertyId: b.propertyId, buildingId: b.buildingId, name: b.name, email: b.email, phone: b.phone || undefined, message: b.message, type: b.type, preferredDate: b.preferredDate || undefined, status: "new" as const, createdAt: new Date().toISOString(), userId: s?.uid };
    st.enquiries.unshift(item);
    return item;
  });
  await notify("enquiry.created", { id: e.id, propertyId: e.propertyId, type: e.type });
  return NextResponse.json({ ok: true, id: e.id });
});
