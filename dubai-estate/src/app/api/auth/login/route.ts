import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, verifyPassword, audit } from "@/lib/server/store";
import { createSessionToken, SESSION_COOKIE, cookieOptions } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, clientIp, HttpError, rateLimit } from "@/lib/server/security";

const Body = z.object({ email: z.string().email().max(160), password: z.string().min(1).max(200) });

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "login", 20, 60_000);
  const { email, password } = await parseJson(req, Body);
  if (!rateLimit(`login-acct:${email.toLowerCase()}`, 8, 15 * 60_000)) throw new HttpError(429, "Too many attempts for this account. Try again in 15 minutes.");
  const u = db().users.find((x) => x.email.toLowerCase() === email.toLowerCase());
  if (!u || !u.active || !verifyPassword(password, u.passwordHash)) {
    audit(null, "auth.login_failed", "user", email.toLowerCase(), undefined, clientIp(req));
    throw new HttpError(401, "Invalid email or password");
  }
  audit({ id: u.id, email: u.email }, "auth.login", "user", u.id, undefined, clientIp(req));
  const res = NextResponse.json({ ok: true, role: u.role });
  res.cookies.set(SESSION_COOKIE, await createSessionToken(u), cookieOptions);
  return res;
});
