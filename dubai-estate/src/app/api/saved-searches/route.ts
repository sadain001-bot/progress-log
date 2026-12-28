import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, newId } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clean } from "@/lib/server/security";
import { alertsFor } from "@/lib/server/alerts";

export const GET = handler(async () => {
  const s = await getSession();
  if (!s) throw new HttpError(401, "Login required");
  return NextResponse.json({ items: db().savedSearches.filter((x) => x.userId === s.uid).map((x) => ({ ...x, alerts: alertsFor(x) })) });
});

const Body = z.object({ name: z.string().min(1).max(80).transform(clean), query: z.record(z.string().max(40), z.string().max(200)) });
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "saved", 20);
  const s = await getSession();
  if (!s) throw new HttpError(401, "Please log in to save searches and receive alerts");
  const b = await parseJson(req, Body);
  if (db().savedSearches.filter((x) => x.userId === s.uid).length >= 20) throw new HttpError(400, "Saved search limit reached (20)");
  const item = mutate((st) => {
    const now = new Date();
    // baseline 30 days back so a new alert immediately shows recent matches (demo-friendly)
    const it = { id: newId("ss"), userId: s.uid, name: b.name, query: b.query, createdAt: now.toISOString(), lastCheckedAt: new Date(now.getTime() - 30 * 864e5).toISOString() };
    st.savedSearches.push(it);
    return it;
  });
  return NextResponse.json({ ok: true, item });
});

const Patch = z.object({ id: z.string().max(40), action: z.enum(["delete", "mark-read"]) });
export const PATCH = handler(async (req: NextRequest) => {
  guardMutation(req, "saved", 30);
  const s = await getSession();
  if (!s) throw new HttpError(401, "Login required");
  const b = await parseJson(req, Patch);
  mutate((st) => {
    if (b.action === "delete") st.savedSearches = st.savedSearches.filter((x) => !(x.id === b.id && x.userId === s.uid));
    else { const x = st.savedSearches.find((y) => y.id === b.id && y.userId === s.uid); if (x) x.lastCheckedAt = new Date().toISOString(); }
  });
  return NextResponse.json({ ok: true });
});
