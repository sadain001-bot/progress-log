import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, hashPassword, mutate, newId, audit } from "@/lib/server/store";
import { createSessionToken, SESSION_COOKIE, cookieOptions } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clean, clientIp } from "@/lib/server/security";

const Body = z.object({
  name: z.string().min(2).max(80).transform(clean),
  email: z.string().email().max(160),
  password: z.string().min(10, "Use at least 10 characters").max(200).regex(/[A-Z]/, "Include an uppercase letter").regex(/[0-9]/, "Include a number"),
  consent: z.literal(true, { error: "Consent is required" }),
});

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "register", 5, 60_000);
  const b = await parseJson(req, Body);
  if (db().users.some((u) => u.email.toLowerCase() === b.email.toLowerCase())) throw new HttpError(409, "An account with this email already exists");
  // Public registration can only ever create the lowest-privilege role.
  const user = mutate((s) => {
    const u = { id: newId("usr"), name: b.name, email: b.email.toLowerCase(), passwordHash: hashPassword(b.password), role: "user" as const, createdAt: new Date().toISOString(), active: true };
    s.users.push(u);
    return u;
  });
  audit({ id: user.id, email: user.email }, "auth.register", "user", user.id, undefined, clientIp(req));
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(user), cookieOptions);
  return res;
});
