import { NextResponse, type NextRequest } from "next/server";
import { nearbyPois } from "@/lib/server/pois";
import { rateLimit, clientIp } from "@/lib/server/security";

export async function GET(req: NextRequest) {
  if (!rateLimit(`pois:${clientIp(req)}`, 30, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));
  const radius = Math.min(Number(req.nextUrl.searchParams.get("r") ?? 2500), 5000);
  if (!(lat > 24.6 && lat < 25.45 && lng > 54.85 && lng < 55.65)) return NextResponse.json({ error: "Location outside Dubai" }, { status: 400 });
  return NextResponse.json(await nearbyPois([lng, lat], radius));
}
