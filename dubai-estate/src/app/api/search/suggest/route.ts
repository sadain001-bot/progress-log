import { NextResponse, type NextRequest } from "next/server";
import { suggest } from "@/lib/server/repo";
import { rateLimit, clientIp } from "@/lib/server/security";

export async function GET(req: NextRequest) {
  if (!rateLimit(`suggest:${clientIp(req)}`, 120, 60_000)) return NextResponse.json({ items: [] }, { status: 429 });
  return NextResponse.json({ items: suggest((req.nextUrl.searchParams.get("q") ?? "").slice(0, 80)) });
}
