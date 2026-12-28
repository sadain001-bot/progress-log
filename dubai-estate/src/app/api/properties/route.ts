import { NextResponse, type NextRequest } from "next/server";
import { parseFilters } from "@/lib/search";
import { cardOf, searchProperties } from "@/lib/server/repo";
import { askingStats } from "@/lib/stats";
import { rateLimit, clientIp } from "@/lib/server/security";

/** Public search API. GET /api/properties?transaction=sale&community=dubai-south&beds=2&maxPrice=1300000 */
export async function GET(req: NextRequest) {
  if (!rateLimit(`props:${clientIp(req)}`, 120, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const r = searchProperties(parseFilters(req.nextUrl.searchParams));
  const st = askingStats(r.all);
  return NextResponse.json({
    total: r.total, page: r.page, pageSize: r.pageSize, items: r.items.map(cardOf),
    stats: { avgSalePsf: st.avgSalePsf, avgAnnualRent: st.avgAnnualRent, avgSalePrice: st.avgSalePrice, estGrossYield: st.estGrossYield, basis: "asking", verification: "demo" },
  });
}
