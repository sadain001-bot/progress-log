import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Train, Route, MapPin, TrendingUp, AlertTriangle, CheckCircle2, Building2 } from "lucide-react";
import { SmartImage } from "@/components/ui/SmartImage";
import { DataBadge, SourceNote } from "@/components/ui/DataBadge";
import { Stat, SectionHeader } from "@/components/ui/Card";
import { MiniMap } from "@/components/map/MiniMap";
import { NearbyList } from "@/components/NearbyList";
import { MarketCharts } from "@/components/detail/MarketCharts";
import { PropertyCard } from "@/components/PropertyCard";
import { Tabs } from "@/components/detail/Tabs";
import { db } from "@/lib/server/store";
import { buildingStats, buildingsIn, cardOf, communityStats, getCommunity, published, seriesFor } from "@/lib/server/repo";
import { buildingFeature, communityFeature, listingFeature } from "@/lib/server/geo-features";
import { fmtAED, fmtNum, fmtPct, titleCase } from "@/lib/format";
import { abs } from "@/lib/site";
import type { CardDTO } from "@/lib/dto";

type P = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = getCommunity((await params).slug);
  if (!c) return { title: "Area not found" };
  return { title: `${c.name} — Area Guide, Prices & Rental Yields`, description: `${c.tagline} Prices per sq ft, rents, estimated yields, buildings, facilities and investment considerations for ${c.name}, Dubai.`, alternates: { canonical: `/dubai/areas/${c.slug}` }, openGraph: { title: `${c.name}, Dubai`, description: c.tagline } };
}

export default async function AreaPage({ params }: P) {
  const c = getCommunity((await params).slug);
  if (!c) notFound();
  const st = communityStats(c);
  const series = seriesFor("community", c.id);
  const blds = buildingsIn(c.id);
  const props = published().filter((p) => p.communityId === c.id);
  const sale = props.filter((p) => p.transaction === "sale").sort((a, b) => a.price - b.price);
  const rent = props.filter((p) => p.transaction === "rent").sort((a, b) => a.price - b.price);
  const first = series?.points[0], last = series?.points.at(-1);
  const growth = first && last ? ((last.avgSalePsf - first.avgSalePsf) / first.avgSalePsf) * 100 : undefined;
  const developers = Array.from(new Set(blds.map((b) => b.developerId))).map((id) => db().developers.find((d) => d.id === id)!).filter(Boolean);
  const jsonLd = { "@context": "https://schema.org", "@type": "Place", name: `${c.name}, Dubai`, description: c.description, geo: { "@type": "GeoCoordinates", latitude: c.center[1], longitude: c.center[0] }, url: abs(`/dubai/areas/${c.slug}`) };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="relative">
        <SmartImage src={c.image} alt={c.name} className="h-[300px] w-full md:h-[380px]" w={2000} priority />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        <div className="container absolute inset-x-0 bottom-0 pb-8 text-white">
          <nav className="text-[12.5px] text-white/70"><Link href="/dubai/areas" className="hover:text-white">Areas</Link> / {c.name}</nav>
          <h1 className="mt-2 font-display text-[38px] font-semibold tracking-tight md:text-[52px]">{c.name}</h1>
          <p className="max-w-2xl text-[16px] text-white/85">{c.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/map?area=${c.slug}`} className="rounded-xl bg-white px-4 py-2.5 text-[13.5px] font-semibold text-navy">View on interactive map</Link>
            <Link href={`/buy?community=${c.slug}`} className="rounded-xl bg-white/15 px-4 py-2.5 text-[13.5px] font-semibold backdrop-blur hover:bg-white/25">{st.saleCount} for sale</Link>
            <Link href={`/rent?community=${c.slug}`} className="rounded-xl bg-white/15 px-4 py-2.5 text-[13.5px] font-semibold backdrop-blur hover:bg-white/25">{st.rentCount} for rent</Link>
          </div>
        </div>
      </section>

      <div className="container mt-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Stat accent label="Avg asking sale price" value={fmtAED(st.avgSalePrice, { compact: true })} />
          <Stat label="Avg asking annual rent" value={fmtAED(st.avgAnnualRent, { compact: true })} />
          <Stat label="Avg sale price / sq ft" value={st.avgSalePsf ? `AED ${fmtNum(st.avgSalePsf)}` : "—"} />
          <Stat label="Est. gross rental yield" value={fmtPct(st.estGrossYield)} />
          <Stat label="Listings available" value={st.saleCount + st.rentCount} sub={`${st.saleCount} sale · ${st.rentCount} rent`} />
          <Stat label="Properties sold (registered)" value={<span className="text-[15px] text-ink-300">Unavailable</span>} sub="Requires DLD feed" />
        </div>
        <SourceNote v="demo" source="Live platform asking prices (DEMO listings) — not DLD transactions" period={`As of ${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`} />

        <div className="mt-10 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <SectionHeader eyebrow="Overview" title={`About ${c.name}`} />
            <p className="text-[15.5px] leading-relaxed text-ink-700">{c.description}</p>
            <div className="mt-2"><DataBadge v="indicative" label="Editorial overview" /></div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <InfoList icon={<Building2 className="h-4 w-4" />} title="Community characteristics" items={c.characteristics} />
              <InfoList icon={<Route className="h-4 w-4" />} title="Major roads" items={c.majorRoads} />
              <InfoList icon={<MapPin className="h-4 w-4" />} title="Connectivity" items={c.connectivity} />
              <InfoList icon={<Train className="h-4 w-4" />} title="Transport options" items={c.transport} />
            </div>
          </div>
          <div>
            <SectionHeader eyebrow="Location" title="Area map" />
            <MiniMap community={communityFeature(c)} buildings={blds.map((b) => buildingFeature(b, props.filter((p) => p.buildingId === b.id).length))} listings={props.map(listingFeature)} height={380} />
            <p className="mt-2 flex items-center gap-2 text-[11.5px] text-ink-400"><DataBadge v="estimated" label="Approx. boundary" />Centre at {c.center[1].toFixed(4)}, {c.center[0].toFixed(4)}. Boundary is approximate.</p>
          </div>
        </div>

        <section className="mt-14">
          <SectionHeader eyebrow="Property market" title="Price and rental trends" sub="Historical series are DEMO data; live figures come from current asking prices." />
          {series ? <MarketCharts points={series.points} byBeds={st.byBeds} scopeLabel={c.name} /> : null}
        </section>

        <section className="mt-14">
          <SectionHeader eyebrow="Buildings & developments" title={`Buildings in ${c.name}`} action={<Link href={`/dubai/buildings?community=${c.slug}`} className="link text-[14px]">All buildings →</Link>} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {blds.map((b) => {
              const bs = buildingStats(b);
              return (
                <Link key={b.id} href={`/dubai/buildings/${b.slug}`} className="card group overflow-hidden hover:shadow-lift">
                  <SmartImage src={b.images[0]} alt={b.name} className="aspect-[16/9]" w={700} label />
                  <div className="p-4">
                    <div className="flex items-center gap-2"><h3 className="font-display text-[17px] font-semibold">{b.name}</h3><DataBadge v="demo" /></div>
                    <div className="text-[12.5px] text-ink-400">{titleCase(b.buildingType)} · {b.completionStatus === "off-plan" ? `Off-plan · ${b.completionYear}` : `Ready · ${b.completionYear}`}</div>
                    <div className="mt-2 text-[13px] text-ink-500">{bs.saleCount} for sale · {bs.rentCount} for rent{bs.avgSalePsf ? ` · AED ${fmtNum(bs.avgSalePsf)}/sq ft` : ""}{bs.estGrossYield ? ` · ${fmtPct(bs.estGrossYield)} yield` : ""}</div>
                  </div>
                </Link>
              );
            })}
          </div>
          {developers.length ? <p className="mt-3 text-[13px] text-ink-500">Developers active here (demo): {developers.map((d, i) => <span key={d.id}>{i ? ", " : ""}<Link href={`/dubai/developers/${d.slug}`} className="link">{d.name}</Link></span>)}</p> : null}
        </section>

        <section className="mt-14">
          <SectionHeader eyebrow="Facilities" title="Nearby facilities" sub="Schools, hospitals, clinics, malls, supermarkets, restaurants, metro, bus, parks and beaches within ~3 km of the community centre." />
          <NearbyList center={c.center} radius={3000} grouped />
        </section>

        <section className="mt-14">
          <SectionHeader eyebrow="Investment analysis" title="Investment considerations" />
          <div className="grid gap-4 lg:grid-cols-4">
            <Stat label="Rental demand (editorial)" value={titleCase(c.investment.rentalDemand)} />
            <Stat label="Capital appreciation (demo series)" value={growth !== undefined ? `${growth > 0 ? "+" : ""}${growth.toFixed(1)}%` : "—"} sub="Asking AED/sq ft, 2023-Q4 → 2026-Q3 · DEMO" />
            <Stat label="Est. gross rental yield" value={fmtPct(st.estGrossYield)} sub="Asking rent ÷ asking price" />
            <Stat label="Entry-level price" value={fmtAED(st.minSalePrice, { compact: true })} sub={`Lowest asking · rent from ${fmtAED(st.minAnnualRent, { compact: true })}/yr`} />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="card p-5"><div className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Opportunities</div><ul className="mt-2 space-y-1.5 text-[14px] text-ink-700">{c.investment.highlights.map((h) => <li key={h}>• {h}</li>)}</ul></div>
            <div className="card p-5"><div className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-amber-600" />Risks & considerations</div><ul className="mt-2 space-y-1.5 text-[14px] text-ink-700">{c.investment.risks.map((h) => <li key={h}>• {h}</li>)}</ul></div>
          </div>
          <p className="mt-3 text-[12px] text-ink-400"><TrendingUp className="mr-1 inline h-3.5 w-3.5" />General information only — not investment advice. Verify with DLD data and a RERA-licensed professional. <Link href={`/assistant?q=${encodeURIComponent(`Is ${c.name} a good area for investment?`)}`} className="link">Ask the AI assistant about {c.name} →</Link></p>
        </section>

        <section className="mt-14">
          <SectionHeader eyebrow="Available properties" title={`Properties in ${c.name}`} />
          <Tabs tabs={[
            { id: "sale", label: `For sale (${sale.length})`, content: <Grid items={sale.slice(0, 8).map(cardOf)} more={sale.length > 8 ? `/buy?community=${c.slug}` : undefined} /> },
            { id: "rent", label: `For rent (${rent.length})`, content: <Grid items={rent.slice(0, 8).map(cardOf)} more={rent.length > 8 ? `/rent?community=${c.slug}` : undefined} /> },
          ]} />
        </section>
      </div>
    </div>
  );
}

function InfoList({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  return <div className="rounded-2xl border border-line p-4"><div className="flex items-center gap-2 text-[13px] font-semibold text-navy">{icon}{title}</div><ul className="mt-2 space-y-1 text-[13.5px] text-ink-700">{items.map((i) => <li key={i}>• {i}</li>)}</ul></div>;
}
function Grid({ items, more }: { items: CardDTO[]; more?: string }) {
  if (!items.length) return <p className="text-ink-400">No listings currently available.</p>;
  return <><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{items.map((p) => <PropertyCard key={p.id} p={p} />)}</div>{more ? <div className="mt-5 text-center"><Link href={more} className="link font-medium">View all →</Link></div> : null}</>;
}
