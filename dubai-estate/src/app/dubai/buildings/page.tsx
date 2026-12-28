import type { Metadata } from "next";
import Link from "next/link";
import { SmartImage } from "@/components/ui/SmartImage";
import { DataBadge } from "@/components/ui/DataBadge";
import { db } from "@/lib/server/store";
import { buildingStats } from "@/lib/server/repo";
import { fmtNum, fmtPct, titleCase, cn } from "@/lib/format";

export const metadata: Metadata = { title: "Dubai Buildings Directory", description: "Explore Dubai residential towers and developments: asking prices, rents, price per sq ft and estimated yields.", alternates: { canonical: "/dubai/buildings" } };
export const dynamic = "force-dynamic";

export default async function BuildingsPage({ searchParams }: { searchParams: Promise<{ community?: string; status?: string }> }) {
  const sp = await searchParams;
  const s = db();
  const com = s.communities.find((c) => c.slug === sp.community);
  const list = s.buildings.filter((b) => (!com || b.communityId === com.id) && (!sp.status || b.completionStatus === sp.status)).sort((a, b) => a.name.localeCompare(b.name));
  const withStatus = (status: string) => new URLSearchParams({ ...(sp.community ? { community: sp.community } : {}), status }).toString();
  return (
    <div className="container py-10">
      <div className="eyebrow">Building directory</div>
      <h1 className="h-display mt-2 text-[34px]">{com ? `Buildings in ${com.name}` : "Dubai buildings & developments"}</h1>
      <p className="mt-2 max-w-2xl text-ink-500">Every building has its own analytics page. <DataBadge v="demo" className="align-middle" /> All buildings in this build are fictional demo records.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/dubai/buildings" className={cn("chip", !com && !sp.status && "chip-active")}>All</Link>
        <Link href={`/dubai/buildings?${withStatus("ready")}`} className={cn("chip", sp.status === "ready" && "chip-active")}>Ready</Link>
        <Link href={`/dubai/buildings?${withStatus("off-plan")}`} className={cn("chip", sp.status === "off-plan" && "chip-active")}>Off-plan</Link>
        {s.communities.map((c) => <Link key={c.id} href={`/dubai/buildings?community=${c.slug}`} className={cn("chip", com?.id === c.id && "chip-active")}>{c.name}</Link>)}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((b) => {
          const st = buildingStats(b);
          const c = s.communities.find((x) => x.id === b.communityId)!;
          return (
            <Link key={b.id} href={`/dubai/buildings/${b.slug}`} className="card group overflow-hidden hover:shadow-lift">
              <SmartImage src={b.images[0]} alt={b.name} className="aspect-[4/3]" w={600} label />
              <div className="p-4">
                <div className="flex items-center gap-2"><h2 className="font-display text-[16.5px] font-semibold">{b.name}</h2><DataBadge v="demo" /></div>
                <div className="text-[12.5px] text-ink-400">{c.name} · {titleCase(b.buildingType)}</div>
                <div className="mt-2 text-[12.5px] text-ink-500">{b.completionStatus === "off-plan" ? `Off-plan · ${b.completionYear}` : `Ready · ${b.completionYear}`} · {st.saleCount + st.rentCount} listings</div>
                <div className="text-[12.5px] text-ink-500">{st.avgSalePsf ? `AED ${fmtNum(st.avgSalePsf)}/sq ft` : "—"}{st.estGrossYield ? ` · ${fmtPct(st.estGrossYield)} est. yield` : ""}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
