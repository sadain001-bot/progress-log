import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/store";
import { cardOf } from "@/lib/server/repo";

/** Resolve property IDs / building IDs to card data (Saved page). */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 100);
  const bids = (req.nextUrl.searchParams.get("buildings") ?? "").split(",").filter(Boolean).slice(0, 100);
  const s = db();
  return NextResponse.json({
    properties: s.properties.filter((p) => ids.includes(p.id) && p.status === "published").map(cardOf),
    buildings: s.buildings.filter((b) => bids.includes(b.id)).map((b) => ({ id: b.id, slug: b.slug, name: b.name, image: b.images[0], community: s.communities.find((c) => c.id === b.communityId)?.name })),
  });
}
