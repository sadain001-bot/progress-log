import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataBadge } from "@/components/ui/DataBadge";
import { SectionHeader, Stat, Empty } from "@/components/ui/Card";
import { SmartImage } from "@/components/ui/SmartImage";
import { PropertyCard } from "@/components/PropertyCard";
import { db } from "@/lib/server/store";
import { cardOf, getDeveloper, published } from "@/lib/server/repo";
import { titleCase } from "@/lib/format";
import type { Project } from "@/lib/types";

type P = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = getDeveloper((await params).slug);
  return d ? { title: `${d.name} — Projects & Properties`, description: d.description, alternates: { canonical: `/dubai/developers/${d.slug}` } } : { title: "Developer not found" };
}

export default async function DeveloperPage({ params }: P) {
  const d = getDeveloper((await params).slug);
  if (!d) notFound();
  const s = db();
  const projects = s.projects.filter((p) => p.developerId === d.id);
  const props = published().filter((p) => p.developerId === d.id);
  const offPlan = projects.filter((p) => p.status === "under-construction" || p.status === "launched");
  const completed = projects.filter((p) => p.status === "completed");
  const other = projects.filter((p) => !offPlan.includes(p) && !completed.includes(p));
  const areas = d.areas.map((slug) => s.communities.find((c) => c.slug === slug)).filter((c) => !!c);
  const list = (title: string, items: Project[]) => items.length ? (
    <div className="mt-6"><div className="mb-2 text-[13px] font-semibold text-ink-500">{title} ({items.length})</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <Link key={p.id} href={`/dubai/projects/${p.slug}`} className="card flex items-center gap-3 p-3 hover:shadow-lift"><SmartImage src={p.image} alt={p.name} className="h-16 w-20 rounded-lg" w={200} /><div><div className="font-semibold">{p.name}</div><div className="text-[12px] text-ink-400">{titleCase(p.status)}{p.handoverYear ? ` · ${p.handoverYear}` : ""}</div></div></Link>)}</div>
    </div>
  ) : null;
  return (
    <div className="container py-10">
      <nav className="text-[12.5px] text-ink-400"><Link href="/dubai/developers" className="hover:text-ink">Developers</Link> / {d.name}</nav>
      <div className="mt-4 flex items-start gap-5">
        <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl text-[22px] font-bold text-white" style={{ background: d.logoColor }} aria-label={`${d.shortName} monogram`}>{d.shortName.slice(0, 2).toUpperCase()}</div>
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="h-display text-[34px]">{d.name}</h1>{d.isFictional ? <DataBadge v="demo" /> : <DataBadge v="indicative" label="Public info" />}</div>
          <p className="mt-2 max-w-3xl text-[15px] text-ink-700">{d.description}</p>
          <div className="mt-2 text-[13px] text-ink-400">{d.founded ? `Founded ${d.founded} · ` : ""}{d.headquarters ?? ""}{d.website ? <> · <a href={d.website} className="link" target="_blank" rel="noopener noreferrer nofollow">Official website</a></> : null}</div>
          {!d.isFictional ? <p className="mt-3 rounded-xl bg-mist px-3 py-2 text-[12.5px] text-ink-500">Listed for information only. This platform has <strong>no official partnership</strong> with {d.shortName}. Verify project details with the developer and DLD/RERA.</p> : null}
        </div>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-4"><Stat label="Projects on platform" value={projects.length} /><Stat label="Off-plan / under construction" value={offPlan.length} /><Stat label="Completed" value={completed.length} /><Stat label="Available properties" value={props.length} /></div>
      <section className="mt-10"><SectionHeader title="Areas of operation" /><div className="flex flex-wrap gap-2">{areas.map((c) => <Link key={c!.id} href={`/dubai/areas/${c!.slug}`} className="chip">{c!.name}</Link>)}</div></section>
      <section className="mt-10">
        <SectionHeader title="Projects" />
        {projects.length ? <>{list("Off-plan developments", offPlan)}{list("Completed developments", completed)}{list("Master communities", other)}</> : <Empty title="No projects recorded yet" sub="Projects can be added by an administrator or submitted by the developer." />}
      </section>
      <section className="mt-10">
        <SectionHeader title={`Available properties (${props.length})`} />
        {props.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{props.slice(0, 12).map((p) => <PropertyCard key={p.id} p={cardOf(p)} />)}</div> : <Empty title="No listings currently" sub="Listings appear when authorised agents or the developer publish them." />}
      </section>
    </div>
  );
}
