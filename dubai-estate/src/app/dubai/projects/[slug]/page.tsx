import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SmartImage } from "@/components/ui/SmartImage";
import { DataBadge } from "@/components/ui/DataBadge";
import { SectionHeader, Stat } from "@/components/ui/Card";
import { MiniMap } from "@/components/map/MiniMap";
import { PropertyCard } from "@/components/PropertyCard";
import { db } from "@/lib/server/store";
import { cardOf, getCommunityById, getDeveloperById, getProject, published } from "@/lib/server/repo";
import { askingStats } from "@/lib/stats";
import { buildingFeature, communityFeature, listingFeature } from "@/lib/server/geo-features";
import { fmtAED, fmtNum, fmtPct, titleCase } from "@/lib/format";

type P = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = getProject((await params).slug);
  return p ? { title: `${p.name} — Project`, description: p.description.slice(0, 160), alternates: { canonical: `/dubai/projects/${p.slug}` } } : { title: "Project not found" };
}

export default async function ProjectPage({ params }: P) {
  const p = getProject((await params).slug);
  if (!p) notFound();
  const dev = getDeveloperById(p.developerId);
  const c = getCommunityById(p.communityId)!;
  const blds = db().buildings.filter((b) => b.projectId === p.id);
  const props = published().filter((x) => blds.some((b) => b.id === x.buildingId));
  const st = askingStats(props);
  return (
    <div className="container py-8">
      <nav className="text-[12.5px] text-ink-400"><Link href="/dubai/projects" className="hover:text-ink">Projects</Link> / {p.name}</nav>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="h-display text-[34px]">{p.name}</h1>{p.isDemo ? <DataBadge v="demo" /> : <DataBadge v="indicative" label="Reference entry" />}</div>
          <p className="mt-1 text-ink-500">by {dev ? <Link className="link" href={`/dubai/developers/${dev.slug}`}>{dev.name}</Link> : "—"} · <Link className="link" href={`/dubai/areas/${c.slug}`}>{c.name}</Link></p>
          <SmartImage src={p.image} alt={p.name} className="mt-5 aspect-[16/9] rounded-2xl" w={1400} label />
          <p className="mt-5 text-[15px] leading-relaxed text-ink-700">{p.description}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Stat label="Status" value={titleCase(p.status)} sub={<DataBadge v={p.statusVerification} />} />
            <Stat label={p.status === "completed" ? "Completed" : "Handover"} value={p.handoverYear ?? "Not verified"} />
            <Stat label="Property types" value={<span className="text-[16px]">{p.propertyTypes.map(titleCase).join(", ")}</span>} />
          </div>
          {p.isRealReference ? <p className="mt-4 rounded-xl bg-mist p-3 text-[12.5px] text-ink-500">This is a real, publicly known project listed for reference. No specifications, prices or partnership are claimed. Listings appear here only when uploaded by authorised agents or developers.</p> : null}
        </div>
        <div><MiniMap community={communityFeature(c)} buildings={blds.map((b) => buildingFeature(b))} listings={props.map(listingFeature)} center={p.location} zoom={13} height={460} /></div>
      </div>
      {blds.length ? (
        <>
          <section className="mt-12">
            <SectionHeader title="Buildings in this project" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{blds.map((b) => <Link key={b.id} href={`/dubai/buildings/${b.slug}`} className="card flex items-center gap-3 p-3 hover:shadow-lift"><SmartImage src={b.images[0]} alt={b.name} className="h-16 w-20 rounded-lg" w={200} /><div><div className="font-semibold">{b.name}</div><div className="text-[12px] text-ink-400">{b.completionStatus === "off-plan" ? `Off-plan · ${b.completionYear}` : `Ready · ${b.completionYear}`}</div></div></Link>)}</div>
          </section>
          <section className="mt-10">
            <div className="mb-8 grid gap-3 sm:grid-cols-4"><Stat label="Avg asking sale price" value={fmtAED(st.avgSalePrice, { compact: true })} /><Stat label="Avg AED / sq ft" value={st.avgSalePsf ? fmtNum(st.avgSalePsf) : "—"} /><Stat label="Avg asking rent" value={fmtAED(st.avgAnnualRent, { compact: true })} /><Stat label="Est. gross yield" value={fmtPct(st.estGrossYield)} /></div>
            <SectionHeader title={`Available properties (${props.length})`} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{props.slice(0, 12).map((x) => <PropertyCard key={x.id} p={cardOf(x)} />)}</div>
          </section>
        </>
      ) : null}
    </div>
  );
}
