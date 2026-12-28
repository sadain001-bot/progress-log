import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/** Edge gate for the admin area. Fine-grained permission checks happen again server-side. */
const STAFF = new Set(["super_admin", "admin", "property_manager", "agent", "content_manager"]);

function secret(): Uint8Array | null {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  // Fail closed in production when no secret is configured.
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_DEV_SECRET !== "true") return null;
  return new TextEncoder().encode("dev-only-insecure-secret-change-me-0123456789");
}

export async function middleware(req: NextRequest) {
  const token = req.cookies.get("de_session")?.value;
  const key = secret();
  let role: string | undefined;
  if (token && key) {
    try { role = (await jwtVerify(token, key, { algorithms: ["HS256"] })).payload.role as string; } catch { role = undefined; }
  }
  if (!role || !STAFF.has(role)) {
    if (req.nextUrl.pathname.startsWith("/api/admin")) return NextResponse.json({ error: "Forbidden" }, { status: role ? 403 : 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
