import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, newId, audit } from "@/lib/server/store";
import { handler, guardMutation, HttpError, clean, clientIp } from "@/lib/server/security";
import { saveImages } from "@/lib/server/uploads";
import { getSession } from "@/lib/server/auth";
import { notify } from "@/lib/server/notify";

const Fields = z.object({
  ownerName: z.string().min(2).max(80).transform(clean),
  ownerEmail: z.string().email().max(160),
  ownerPhone: z.string().min(7).max(25).regex(/^[+0-9 ()-]+$/, "Invalid phone"),
  transaction: z.enum(["sale", "rent"]),
  propertyType: z.enum(["apartment", "villa", "townhouse", "penthouse", "commercial", "studio"]),
  communityId: z.string().max(80),
  buildingName: z.string().max(120).transform(clean).optional(),
  price: z.coerce.number().positive().max(1_000_000_000),
  bedrooms: z.coerce.number().int().min(0).max(10),
  bathrooms: z.coerce.number().int().min(1).max(12),
  sizeSqft: z.coerce.number().min(150).max(100_000),
  description: z.string().min(20, "Please describe the property (min 20 characters)").max(4000).transform(clean),
  permitNumber: z.string().max(40).transform(clean).optional(),
  titleDeedRef: z.string().max(40).transform(clean).optional(),
  consent: z.literal("on", { error: "Please confirm you are the owner or authorised" }),
});

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "submit", 3, 10 * 60_000);
  if (Number(req.headers.get("content-length") ?? 0) > 45 * 1024 * 1024) throw new HttpError(413, "Upload too large");
  const fd = await req.formData();
  if (fd.get("website")) throw new HttpError(400, "Rejected"); // honeypot
  const raw: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && v !== "") raw[k] = v;
  const f = Fields.parse(raw);
  if (!db().communities.some((c) => c.id === f.communityId)) throw new HttpError(422, "Unknown community");
  const images = await saveImages(fd.getAll("images").filter((x): x is File => x instanceof File));
  const s = await getSession();
  const { consent: _c, ...data } = f;
  const sub = mutate((st) => {
    const item = { id: newId("sub"), createdAt: new Date().toISOString(), status: "pending" as const, ...data, images };
    st.submissions.unshift(item);
    return item;
  });
  audit(s ? { id: s.uid, email: s.email } : { id: "public", email: f.ownerEmail }, "submission.created", "submission", sub.id, `${f.transaction} ${f.propertyType}`, clientIp(req));
  await notify("submission.created", { id: sub.id });
  return NextResponse.json({ ok: true, id: sub.id });
});
