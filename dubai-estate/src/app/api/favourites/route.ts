import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError } from "@/lib/server/security";

export const GET = handler(async () => {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Login required");
  return NextResponse.json({ items: db().favourites.filter((f) => f.userId === s.uid) });
});

const Body = z.object({ kind: z.enum(["property", "building"]), refId: z.string().min(1).max(160), on: z.boolean() });
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "fav", 60);
  const s = await getSession();
  if (!s) throw new HttpError(401, "Login required");
  const b = await parseJson(req, Body);
  const exists = b.kind === "property" ? db().properties.some((p) => p.id === b.refId) : db().buildings.some((x) => x.id === b.refId);
  if (!exists) throw new HttpError(404, "Not found");
  mutate((st) => {
    st.favourites = st.favourites.filter((f) => !(f.userId === s.uid && f.kind === b.kind && f.refId === b.refId));
    if (b.on) st.favourites.push({ userId: s.uid, kind: b.kind, refId: b.refId, createdAt: new Date().toISOString() });
  });
  return NextResponse.json({ ok: true });
});
