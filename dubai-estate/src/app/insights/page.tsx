import type { Metadata } from "next";
import { InsightsDashboard, type AreaRow } from "@/components/insights/InsightsDashboard";
import { db } from "@/lib/server/store";
import { communityStats, seriesFor, published } from "@/lib/server/repo";
import { askingStats } from "@/lib/stats";

export const metadata: Metadata = { title: "Dubai Real Estate Market Insights", description: "Price per sq ft, rents, rental yields and trends by Dubai community. Compare areas side by side.", alternates: { canonical: "/insights" } };
export const dynamic = "force-dynamic";

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ compare?: string }> }) {
  const sp = await searchParams;
  const all = published();
  const rows: AreaRow[] = db().communities.map((c) => {
    const st = communityStats(c);
    const pts = seriesFor("community", c.id)?.points ?? [];
    const first = pts[0], last = pts.at(-1);
    const apt = askingStats(all.filter((p) => p.communityId === c.id && ["apartment", "studio", "penthouse"].includes(p.propertyType)));
    return {
      slug: c.slug, name: c.name, salePsf: st.avgSalePsf ?? null, avgSale: st.avgSalePrice ?? null, avgRent: st.avgAnnualRent ?? null, yield: st.estGrossYield ?? null,
      sale: st.saleCount, rent: st.rentCount, growth: first && last ? ((last.avgSalePsf - first.avgSalePsf) / first.avgSalePsf) * 100 : 0, series: pts, aptAvg: apt.avgSalePrice ?? null,
    };
  });
  const op = askingStats(all.filter((p) => p.completion === "off-plan"));
  const rd = askingStats(all.filter((p) => p.completion === "ready"));
  const initial = (sp.compare ?? "dubai-south,jumeirah-village-circle,business-bay").split(",").filter((x) => rows.some((r) => r.slug === x)).slice(0, 4);
  return (
    <div className="container py-10">
      <div className="eyebrow">Market intelligence</div>
      <h1 className="h-display mt-2 text-[36px]">Dubai market insights</h1>
      <p className="mt-2 max-w-3xl text-ink-500">All figures below are on an <strong>asking-price basis</strong> from platform listings (DEMO dataset) and are never mixed with registered transaction prices. Historical series are illustrative demo data.</p>
      <InsightsDashboard rows={rows} initialCompare={initial} offPlanVsReady={{ offPlan: { count: op.saleCount, psf: op.avgSalePsf ?? null }, ready: { count: rd.saleCount, psf: rd.avgSalePsf ?? null } }} />
    </div>
  );
}
