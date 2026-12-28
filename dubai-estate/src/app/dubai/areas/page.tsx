import type { Metadata } from "next";
import Link from "next/link";
import { SmartImage } from "@/components/ui/SmartImage";
import { DataBadge } from "@/components/ui/DataBadge";
import { db } from "@/lib/server/store";
import { communityStats } from "@/lib/server/repo";
import { fmtAED, fmtNum, fmtPct, titleCase } from "@/lib/format";

export const metadata: Metadata = { title: "Dubai Areas & Communities", description: "Area intelligence for Dubai's communities: prices per sq ft, rents, estimated yields, facilities and investment considerations.", alternates: { canonical: "/dubai/areas" } };
export const dynamic = "force-dynamic";

export default function AreasPage() {
  const rows = db().communities.map((c) => ({ c, st: communityStats(c) })).sort((a, b) => a.c.name.localeCompare(b.c.name));
  return (
    <div className="container py-10">
      <div className="eyebrow">Area directory</div>
      <h1 className="h-display mt-2 text-[34px]">Dubai areas & communities</h1>
      <p className="mt-2 max-w-2xl text-ink-500">{rows.length} communities with location intelligence. Figures are computed from live asking prices (DEMO dataset) — <Link href="/insights" className="link">compare areas in Market Insights</Link>.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ c, st }) => (
          <Link key={c.id} href={`/dubai/areas/${c.slug}`} className="card group overflow-hidden transition hover:shadow-lift">
            <SmartImage src={c.image} alt={c.name} className="aspect-[16/9] transition duration-500 group-hover:scale-[1.02]" w={800} />
            <div className="p-4">
              <div className="flex items-center justify-between"><h2 className="font-display text-[18px] font-semibold">{c.name}</h2><span className="rounded-full bg-mist px-2 py-0.5 text-[11px] font-medium text-ink-500">{titleCase(c.lifestyle)}</span></div>
              <p className="mt-1 line-clamp-2 text-[13px] text-ink-500">{c.tagline}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-[12px]">
                <div><div className="text-ink-400">Sale / sq ft</div><div className="font-semibold">{st.avgSalePsf ? `AED ${fmtNum(st.avgSalePsf)}` : "—"}</div></div>
                <div><div className="text-ink-400">Avg rent</div><div className="font-semibold">{fmtAED(st.avgAnnualRent, { compact: true })}</div></div>
                <div><div className="text-ink-400">Est. yield</div><div className="font-semibold">{fmtPct(st.estGrossYield)}</div></div>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-[12px] text-ink-400"><DataBadge v="demo" /> Asking-price statistics from demo listings. Community descriptions are editorial (indicative).</p>
    </div>
  );
}
