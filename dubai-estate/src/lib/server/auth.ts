import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role, User } from "../types";
import { db } from "./store";
import { can, type Permission } from "../rbac";

export const SESSION_COOKIE = "de_session";
const MAX_AGE = 60 * 60 * 8;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_DEV_SECRET !== "true") {
      throw new Error("SESSION_SECRET (>= 32 chars) must be set in production");
    }
    return new TextEncoder().encode("dev-only-insecure-secret-change-me-0123456789");
  }
  return new TextEncoder().encode(s);
}

export interface Session { uid: string; role: Role; name: string; email: string }

export async function createSessionToken(u: User) {
  return new SignJWT({ role: u.role, name: u.name, email: u.email }).setProtectedHeader({ alg: "HS256" }).setSubject(u.id).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(secret());
}

export async function verifyToken(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const user = db().users.find((u) => u.id === payload.sub);
    if (!user || !user.active) return null; // deactivated users lose access immediately
    return { uid: user.id, role: user.role, name: user.name, email: user.email };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifyToken(jar.get(SESSION_COOKIE)?.value);
}

export const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE };

export async function requirePermission(p: Permission): Promise<Session> {
  const s = await getSession();
  if (!s || !can(s.role, p)) throw new AuthError(s ? 403 : 401);
  return s;
}

export class AuthError extends Error {
  constructor(public status: 401 | 403) { super(status === 401 ? "Authentication required" : "Insufficient permissions"); }
}
