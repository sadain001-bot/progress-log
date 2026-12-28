import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/server/auth";
import { handler, assertSameOrigin } from "@/lib/server/security";

export const POST = handler(async (req: NextRequest) => {
  assertSameOrigin(req);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
});
