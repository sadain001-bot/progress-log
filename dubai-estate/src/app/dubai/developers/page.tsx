import type { Metadata } from "next";
import Link from "next/link";
import { DataBadge } from "@/components/ui/DataBadge";
import { db } from "@/lib/server/store";
import type { Developer } from "@/lib/types";

export const metadata: Metadata = { title: "Dubai Property Developers", description: "Directory of Dubai real estate developers, their projects, areas of operation and available properties.", alternates: { canonical: "/dubai/developers" } };
export const dynamic = "force-dynamic";

export default function DevelopersPage() {
  const s = db();
  const card = (d: Developer) => {
    const projects = s.projects.filter((p) => p.developerId === d.id).length;
    const listings = s.properties.filter((p) => p.developerId === d.id && p.status === "published").length;
    return (
      <Link key={d.id} href={`/dubai/developers/${d.slug}`} className="card flex gap-4 p-5 hover:shadow-lift">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-[15px] font-bold text-white" style={{ background: d.logoColor }} aria-hidden>{d.shortName.slice(0, 2).toUpperCase()}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-[17px] font-semibold">{d.name}</h2>{d.isFictional ? <DataBadge v="demo" /> : null}</div>
          <p className="mt-1 line-clamp-2 text-[13px] text-ink-500">{d.description}</p>
          <div className="mt-2 text-[12px] text-ink-400">{projects} project{projects === 1 ? "" : "s"} · {listings} listings · {d.areas.length} areas</div>
        </div>
      </Link>
    );
  };
  return (
    <div className="container py-10">
      <div className="eyebrow">Developer directory</div>
      <h1 className="h-display mt-2 text-[34px]">Dubai developers</h1>
      <p className="mt-2 max-w-3xl text-ink-500">Developer names and brief descriptions are compiled from public information for directory purposes. <strong>No official partnership, endorsement or data agreement is implied.</strong> Logos are shown as neutral monograms rather than trademarks.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{s.developers.filter((d) => !d.isFictional).map(card)}</div>
      <h2 className="h-display mt-14 text-[22px]">Demo developers</h2>
      <p className="mt-1 text-[14px] text-ink-500">Fictional developers that own the demo buildings and listings.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{s.developers.filter((d) => d.isFictional).map(card)}</div>
    </div>
  );
}
