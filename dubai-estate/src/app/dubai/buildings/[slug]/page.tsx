import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Car, Train, Landmark, Sparkles, Receipt } from "lucide-react";
import { Gallery } from "@/components/detail/Gallery";
import { DataBadge, SourceNote } from "@/components/ui/DataBadge";
import { Stat, SectionHeader } from "@/components/ui/Card";
import { MiniMap } from "@/components/map/MiniMap";
import { NearbyList } from "@/components/NearbyList";
import { MarketCharts } from "@/components/detail/MarketCharts";
import { PropertyCard } from "@/components/PropertyCard";
import { Tabs } from "@/components/detail/Tabs";
import { SaveButton, ShareButton } from "@/components/detail/SaveButton";
import { EnquiryForm } from "@/components/detail/EnquiryForm";
import { buildingStats, cardOf, getBuilding, getCommunityById, getDeveloperById, getProjectById, published, seriesFor } from "@/lib/server/repo";
import { buildingFeature, communityFeature, listingFeature } from "@/lib/server/geo-features";
import { fmtAED, fmtNum, fmtPct, titleCase } from "@/lib/format";
import { abs } from "@/lib/site";

type P = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = getBuilding((await params).slug);
  if (!b) return { title: "Building not found" };
  const c = getCommunityById(b.communityId);
  return { title: `${b.name}, ${c?.name} — Prices, Rents & Yields`, description: `Asking prices, rents, price per sq ft, estimated yield, amenities and available apartments in ${b.name}, ${c?.name}, Dubai.`, alternates: { canonical: `/dubai/buildings/${b.slug}` } };
}

export default async function BuildingPage({ params }: P) {
  const b = getBuilding((await params).slug);
  if (!b) notFound();
  const c = getCommunityById(b.communityId)!;
  const dev = getDeveloperById(b.developerId);
  const prj = getProjectById(b.projectId);
  const st = buildingStats(b);
  const series = seriesFor("building", b.id);
  const props = published().filter((p) => p.buildingId === b.id);
  const sale = props.filter((p) => p.transaction === "sale");
  const rent = props.filter((p) => p.transaction === "rent");
  const configs = Array.from(new Set(props.map((p) => (p.propertyType === "commercial" ? "Office" : p.bedrooms === 0 ? "Studio" : `${p.bedrooms} BR ${titleCase(p.propertyType)}`)))).sort();
  const jsonLd = { "@context": "https://schema.org", "@type": "ApartmentComplex", name: b.name, description: b.description, address: { "@type": "PostalAddress", addressLocality: c.name, addressRegion: "Dubai", addressCountry: "AE" }, geo: { "@type": "GeoCoordinates", latitude: b.location[1], longitude: b.location[0] }, url: abs(`/dubai/buildings/${b.slug}`) };

  return (
    <div className="container py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-[12.5px] text-ink-400"><Link href="/dubai/buildings" className="hover:text-ink">Buildings</Link> / <Link href={`/dubai/areas/${c.slug}`} className="hover:text-ink">{c.name}</Link> / {b.name}</nav>
      <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="h-display text-[32px] md:text-[40px]">{b.name}</h1>{b.isDemo ? <DataBadge v="demo" /> : null}</div>
          <p className="mt-1 text-ink-500">{titleCase(b.buildingType)} in <Link href={`/dubai/areas/${c.slug}`} className="link">{c.name}</Link>, Dubai · by {dev ? <Link className="link" href={`/dubai/developers/${dev.slug}`}>{dev.name}</Link> : "—"}</p>
        </div>
        <div className="flex gap-2"><SaveButton kind="building" id={b.id} /><ShareButton title={b.name} /><Link href={`/map?area=${c.slug}&building_sel=${b.slug}`} className="inline-flex h-10 items-center rounded-xl bg-navy px-4 text-[13.5px] font-semibold text-white">Open on map</Link></div>
      </div>
      <div className="mt-5"><Gallery images={b.images} alt={b.name} /></div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat accent label="Avg asking sale price" value={fmtAED(st.avgSalePrice, { compact: true })} />
        <Stat label="Avg sale price / sq ft" value={st.avgSalePsf ? `AED ${fmtNum(st.avgSalePsf)}` : "—"} />
        <Stat label="Avg asking annual rent" value={fmtAED(st.avgAnnualRent, { compact: true })} />
        <Stat label="Est. gross yield" value={fmtPct(st.estGrossYield)} sub={!st.estGrossYield ? "Insufficient rental data" : undefined} />
        <Stat label="Apartments for sale" value={st.saleCount} />
        <Stat label="Apartments for rent" value={st.rentCount} />
      </div>
      <SourceNote v="demo" source="Live platform asking prices (DEMO listings)" period="Current" />

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-10">
          <section>
            <SectionHeader eyebrow="Overview" title="Building information" />
            <p className="text-[15px] leading-relaxed text-ink-700">{b.description}</p>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-line p-5 sm:grid-cols-3">
              <Spec k="Developer" v={dev?.name ?? "—"} />
              <Spec k="Project" v={prj ? <Link className="link" href={`/dubai/projects/${prj.slug}`}>{prj.name}</Link> : "—"} />
              <Spec k="Community" v={c.name} />
              <Spec k="Completion status" v={b.completionStatus === "off-plan" ? "Off-plan / under construction" : "Completed"} />
              <Spec k={b.completionStatus === "off-plan" ? "Expected handover" : "Completion year"} v={b.completionYear ?? "Not verified"} />
              <Spec k="Floors" v={b.floors ?? "Not available"} />
              <Spec k="Total units (approx.)" v={b.unitsTotal ?? "Not available"} />
              <Spec k="Property types" v={titleCase(b.buildingType)} />
              <Spec k="Configurations listed" v={configs.join(", ") || "—"} />
              <Spec k="Location" v={`${b.location[1].toFixed(5)}, ${b.location[0].toFixed(5)}`} />
            </dl>
            <p className="mt-2 flex items-center gap-2 text-[11.5px] text-ink-400"><DataBadge v="demo" />Specifications above are demo values, not verified building data. In production these fields carry their own source & verification status.</p>
          </section>
          <section className="grid gap-4 sm:grid-cols-2">
            <Box icon={<Sparkles className="h-4 w-4" />} title="Facilities & amenities">{b.amenities.map((a) => <li key={a}>• {a}</li>)}</Box>
            <Box icon={<Car className="h-4 w-4" />} title="Parking"><li>{b.parking}</li></Box>
            <Box icon={<Receipt className="h-4 w-4" />} title="Service charges"><li>{b.serviceChargePerSqft ? `AED ${b.serviceChargePerSqft}/sq ft/yr` : "Not verified"} <DataBadge v={b.serviceChargeVerification} className="ml-1" /></li><li className="text-[12px] text-ink-400">Verify against the DLD Service Charge Index (Mollak).</li></Box>
            <Box icon={<Train className="h-4 w-4" />} title="Public transport">{b.transport.map((t) => <li key={t}>• {t}</li>)}</Box>
            <Box icon={<Landmark className="h-4 w-4" />} title="Nearby landmarks">{b.landmarks.map((t) => <li key={t}>• {t}</li>)}</Box>
          </section>
          <section>
            <SectionHeader eyebrow="Property market analytics" title="Prices, rents and yields" />
            {series ? <MarketCharts points={series.points} byBeds={st.byBeds} scopeLabel={b.name} /> : null}
          </section>
          <section>
            <SectionHeader eyebrow="Available listings" title={`Apartments in ${b.name}`} />
            <Tabs tabs={[
              { id: "sale", label: `For sale (${sale.length})`, content: sale.length ? <div className="grid gap-4 sm:grid-cols-2">{sale.map((p) => <PropertyCard key={p.id} p={cardOf(p)} />)}</div> : <p className="text-ink-400">None available.</p> },
              { id: "rent", label: `For rent (${rent.length})`, content: rent.length ? <div className="grid gap-4 sm:grid-cols-2">{rent.map((p) => <PropertyCard key={p.id} p={cardOf(p)} />)}</div> : <p className="text-ink-400">{b.completionStatus === "off-plan" ? "Off-plan building — no rentals until handover." : "None available."}</p> },
            ]} />
          </section>
        </div>
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <MiniMap community={communityFeature(c)} buildings={[buildingFeature(b, props.length)]} listings={props.map(listingFeature)} center={b.location} zoom={15} height={300} selectedBuildingId={b.id} />
          <div className="card p-5">
            <div className="font-display text-[17px] font-semibold">Ask about {b.name}</div>
            <p className="mb-3 text-[12.5px] text-ink-400">Your enquiry goes to the platform team.</p>
            <EnquiryForm buildingId={b.id} defaultMessage={`I'm interested in units at ${b.name}, ${c.name}. Please share availability.`} />
          </div>
          <div><div className="mb-2 text-[13px] font-semibold">Nearby facilities</div><NearbyList center={b.location} limit={10} /></div>
        </aside>
      </div>
    </div>
  );
}

function Spec({ k, v }: { k: string; v: React.ReactNode }) { return <div><dt className="text-[12px] text-ink-400">{k}</dt><dd className="mt-0.5 text-[14px] font-medium">{v}</dd></div>; }
function Box({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) { return <div className="rounded-2xl border border-line p-4"><div className="flex items-center gap-2 text-[13px] font-semibold text-navy">{icon}{title}</div><ul className="mt-2 space-y-1 text-[13.5px] text-ink-700">{children}</ul></div>; }
