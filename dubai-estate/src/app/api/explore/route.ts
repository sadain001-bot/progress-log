import { NextResponse, type NextRequest } from "next/server";
import { parseFilters } from "@/lib/search";
import { buildingStats, buildingsIn, cardOf, communityStats, getBuilding, getCommunity, getCommunityById, getDeveloperById, searchProperties } from "@/lib/server/repo";

/** Panel data for the map explorer: ?community=slug or ?building=slug, plus current filters. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const f = parseFilters(sp);
  const bSlug = sp.get("building");
  const cSlug = sp.get("community");
  if (bSlug) {
    const b = getBuilding(bSlug);
    if (!b) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const c = getCommunityById(b.communityId)!;
    const dev = getDeveloperById(b.developerId);
    const r = searchProperties({ ...f, community: undefined, building: b.slug, pageSize: 60 });
    return NextResponse.json({ kind: "building", building: { ...b, communityName: c.name, communitySlug: c.slug, developerName: dev?.name, developerSlug: dev?.slug }, stats: buildingStats(b), listings: r.items.map(cardOf), matches: r.total });
  }
  if (cSlug) {
    const c = getCommunity(cSlug);
    if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const r = searchProperties({ ...f, community: c.slug, building: undefined, pageSize: 60 });
    return NextResponse.json({
      kind: "community",
      community: { id: c.id, slug: c.slug, name: c.name, tagline: c.tagline, boundary: c.boundary, center: c.center, image: c.image, transport: c.transport },
      stats: communityStats(c),
      buildings: buildingsIn(c.id).map((b) => { const s = buildingStats(b); return { id: b.id, slug: b.slug, name: b.name, completion: b.completionStatus, type: b.buildingType, image: b.images[0], sale: s.saleCount, rent: s.rentCount, salePsf: s.avgSalePsf, yield: s.estGrossYield }; }),
      listings: r.items.map(cardOf), matches: r.total,
    });
  }
  return NextResponse.json({ error: "community or building required" }, { status: 400 });
}
