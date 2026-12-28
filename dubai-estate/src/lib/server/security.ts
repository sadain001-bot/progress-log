import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import { AuthError } from "./auth";

const buckets = new Map<string, { count: number; reset: number }>();

/** Fixed-window in-memory rate limiter. Use Redis/Upstash when running more than one instance. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { count: 1, reset: now + windowMs }); return true; }
  b.count++;
  return b.count <= limit;
}

export function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

/** CSRF defence for cookie-authenticated mutations: require same-origin Origin/Referer. */
export function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin") ?? req.headers.get("referer");
  if (!origin) throw new HttpError(403, "Missing origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw new HttpError(403, "Cross-origin request blocked");
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(403, "Invalid origin");
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function parseJson<S extends ZodTypeAny>(req: NextRequest, schema: S, maxBytes = 100_000): Promise<z.output<S>> {
  if (Number(req.headers.get("content-length") ?? 0) > maxBytes) throw new HttpError(413, "Payload too large");
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, "Payload too large");
  let raw: unknown;
  try { raw = JSON.parse(text || "{}"); } catch { throw new HttpError(400, "Invalid JSON"); }
  return schema.parse(raw);
}

/** Wrap route handlers: consistent error mapping, no stack traces leaked. */
export function handler<C>(fn: (req: NextRequest, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ZodError) return NextResponse.json({ error: "Validation failed", issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 422 });
      if (e instanceof AuthError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error("[api]", e);
      return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
  };
}

export function guardMutation(req: NextRequest, bucket: string, limit = 30, windowMs = 60_000) {
  assertSameOrigin(req);
  if (!rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs)) throw new HttpError(429, "Too many requests — please slow down");
}

/** Strip control chars & trim; React escapes output, this is defence in depth for stored text. */
export const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
