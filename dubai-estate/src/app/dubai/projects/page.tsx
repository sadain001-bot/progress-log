import type { Metadata } from "next";
import Link from "next/link";
import { SmartImage } from "@/components/ui/SmartImage";
import { DataBadge } from "@/components/ui/DataBadge";
import { db } from "@/lib/server/store";
import { titleCase, cn } from "@/lib/format";

export const metadata: Metadata = { title: "Dubai Projects — Off-plan & Completed", description: "Directory of Dubai residential projects and master communities by developer, status and handover year.", alternates: { canonical: "/dubai/projects" } };
export const dynamic = "force-dynamic";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const s = db();
  const list = s.projects.filter((p) => !status || p.status === status);
  return (
    <div className="container py-10">
      <div className="eyebrow">Project directory</div>
      <h1 className="h-display mt-2 text-[34px]">Dubai projects</h1>
      <p className="mt-2 max-w-2xl text-ink-500">Real projects appear as <strong>reference entries only</strong> (name, developer, location, broad status — no specifications claimed). Demo projects illustrate the full project → building → listing structure.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/dubai/projects" className={cn("chip", !status && "chip-active")}>All</Link>
        {["completed", "under-construction", "master-community"].map((x) => <Link key={x} href={`/dubai/projects?status=${x}`} className={cn("chip", status === x && "chip-active")}>{titleCase(x)}</Link>)}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => {
          const dev = s.developers.find((d) => d.id === p.developerId);
          const c = s.communities.find((x) => x.id === p.communityId);
          return (
            <Link key={p.id} href={`/dubai/projects/${p.slug}`} className="card overflow-hidden hover:shadow-lift">
              <SmartImage src={p.image} alt={p.name} className="aspect-[16/9]" w={700} label />
              <div className="p-4">
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-[17px] font-semibold">{p.name}</h2>{p.isDemo ? <DataBadge v="demo" /> : <DataBadge v="indicative" label="Reference" />}</div>
                <div className="text-[12.5px] text-ink-400">{dev?.name} · {c?.name}</div>
                <div className="mt-2 text-[12.5px] text-ink-500">{titleCase(p.status)}{p.handoverYear ? ` · ${p.status === "completed" ? "Completed" : "Handover"} ${p.handoverYear}` : ""}</div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
