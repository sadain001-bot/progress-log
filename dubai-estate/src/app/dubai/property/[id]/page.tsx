import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BedDouble, Bath, Ruler, Sofa, Building2, Eye, Car, CalendarCheck, ShieldAlert, Phone, Mail, MessageCircle, TrainFront, LayoutPanelTop, Video } from "lucide-react";
import { Gallery } from "@/components/detail/Gallery";
import { DataBadge } from "@/components/ui/DataBadge";
import { SectionHeader } from "@/components/ui/Card";
import { MiniMap } from "@/components/map/MiniMap";
import { NearbyList } from "@/components/NearbyList";
import { PropertyCard } from "@/components/PropertyCard";
import { SaveButton, ShareButton, CompareToggle } from "@/components/detail/SaveButton";
import { EnquiryForm } from "@/components/detail/EnquiryForm";
import { InvestmentCalculator } from "@/components/calc/InvestmentCalculator";
import { buildingStats, cardOf, communityStats, getAgency, getAgent, getBuildingById, getCommunityById, getDeveloperById, getProperty, published } from "@/lib/server/repo";
import { buildingFeature, communityFeature, listingFeature } from "@/lib/server/geo-features";
import { CURATED_POIS } from "@/lib/data/developers";
import { distanceKm } from "@/lib/data/geo";
import { ownershipCosts, grossYield, netYield } from "@/lib/finance";
import { fmtAED, fmtNum, fmtPct, bedsLabel, titleCase, fmtDate } from "@/lib/format";
import { abs } from "@/lib/site";
import { db, mutate } from "@/lib/server/store";
import type { Verification } from "@/lib/types";

type P = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = getProperty((await params).id);
  if (!p || p.status !== "published") return { title: "Listing not found", robots: { index: false } };
  const c = getCommunityById(p.communityId);
  return {
    title: `${p.title} — ${fmtAED(p.price)}`,
    description: `${bedsLabel(p.bedrooms)}, ${fmtNum(p.sizeSqft)} sq ft ${p.propertyType} ${p.transaction === "sale" ? "for sale" : "for rent"} in ${c?.name}, Dubai. Ref ${p.id}.`,
    alternates: { canonical: `/dubai/property/${p.id}` },
    openGraph: { title: p.title, images: p.images[0]?.startsWith("photo-") ? [`https://images.unsplash.com/${p.images[0]}?w=1200&q=70`] : undefined },
  };
}

export default async function PropertyPage({ params }: P) {
  const p = getProperty((await params).id);
  if (!p || p.status !== "published") notFound();
  mutate((s) => { s.pageViews[p.id] = (s.pageViews[p.id] ?? 0) + 1; });
  const c = getCommunityById(p.communityId)!;
  const b = getBuildingById(p.buildingId);
  const dev = getDeveloperById(p.developerId);
  const agent = getAgent(p.agentId);
  const agency = agent ? getAgency(agent.agencyId) : undefined;
  const bst = b ? buildingStats(b) : undefined;
  const cst = communityStats(c);
  const rentPsf = bst?.avgRentPsf ?? cst.avgRentPsf;
  const salePsf = bst?.avgSalePsf ?? cst.avgSalePsf;
  const estRent = p.transaction === "sale" && rentPsf ? Math.round((rentPsf * p.sizeSqft) / 1000) * 1000 : undefined;
  const estValue = p.transaction === "rent" && salePsf ? Math.round((salePsf * p.sizeSqft) / 5000) * 5000 : undefined;
  const own = ownershipCosts(p.sizeSqft, b?.serviceChargePerSqft);
  const gy = estRent ? grossYield(estRent, p.price) : undefined;
  const ny = estRent && own.total !== undefined ? netYield(estRent, own.total, p.price) : undefined;
  const metro = CURATED_POIS.filter((x) => x.category === "metro").map((m) => ({ ...m, d: distanceKm(p.location, m.location) })).sort((a, b2) => a.d - b2.d)[0];
  const similar = published().filter((x) => x.id !== p.id && x.communityId === p.communityId && x.transaction === p.transaction).sort((a, b2) => Math.abs(a.price - p.price) - Math.abs(b2.price - p.price)).slice(0, 4);
  const whatsappText = encodeURIComponent(`Hello ${agent?.name ?? ""}, I'm interested in ${p.title} (Ref ${p.id}) listed at ${fmtAED(p.price)}. ${abs(`/dubai/property/${p.id}`)}`);
  const psf = p.price / p.sizeSqft;
  const hist = p.priceHistory;
  const views = (db().pageViews[p.id] ?? 0) + p.views;
  const jsonLd = {
    "@context": "https://schema.org", "@type": "RealEstateListing", name: p.title, url: abs(`/dubai/property/${p.id}`), datePosted: p.listedAt,
    offers: { "@type": "Offer", price: p.price, priceCurrency: "AED" },
    about: { "@type": p.propertyType === "villa" || p.propertyType === "townhouse" ? "SingleFamilyResidence" : "Apartment", numberOfRooms: p.bedrooms, floorSize: { "@type": "QuantitativeValue", value: p.sizeSqft, unitCode: "FTK" }, address: { "@type": "PostalAddress", addressLocality: c.name, addressRegion: "Dubai", addressCountry: "AE" }, geo: { "@type": "GeoCoordinates", latitude: p.location[1], longitude: p.location[0] } },
  };
  const facts: [React.ReactNode, string, React.ReactNode][] = [
    [<Building2 key="t" className="h-4 w-4" />, "Property type", titleCase(p.propertyType)],
    [<BedDouble key="b" className="h-4 w-4" />, "Bedrooms", p.propertyType === "commercial" ? "—" : bedsLabel(p.bedrooms)],
    [<Bath key="ba" className="h-4 w-4" />, "Bathrooms", p.bathrooms],
    [<Ruler key="r" className="h-4 w-4" />, "Built-up area", `${fmtNum(p.sizeSqft)} sq ft (${fmtNum(p.sizeSqft * 0.092903, 1)} m²)`],
    [<Ruler key="psf" className="h-4 w-4" />, "Price per sq ft", `AED ${fmtNum(psf)}`],
    [<Sofa key="f" className="h-4 w-4" />, "Furnishing", titleCase(p.furnishing)],
    [<LayoutPanelTop key="fl" className="h-4 w-4" />, "Floor", p.floor ?? "—"],
    [<Eye key="v" className="h-4 w-4" />, "View", p.view ?? "—"],
    [<Car key="c" className="h-4 w-4" />, "Parking", `${p.parkingSpaces} space${p.parkingSpaces > 1 ? "s" : ""}`],
    [<ShieldAlert key="co" className="h-4 w-4" />, "Condition", titleCase(p.condition)],
    [<Building2 key="cs" className="h-4 w-4" />, "Completion status", p.completion === "off-plan" ? `Off-plan · handover ${p.handoverDate ?? b?.completionYear ?? "TBC"}` : "Ready"],
    [<CalendarCheck key="a" className="h-4 w-4" />, "Availability", p.transaction === "rent" ? (p.availableFrom ? `From ${fmtDate(p.availableFrom)}` : "Immediate") : p.completion === "off-plan" ? "On handover" : "Vacant on transfer (demo)"],
  ];

  return (
    <div className="container py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-[12.5px] text-ink-400"><Link href={p.transaction === "sale" ? "/buy" : "/rent"} className="hover:text-ink">{p.transaction === "sale" ? "Buy" : "Rent"}</Link> / <Link href={`/dubai/areas/${c.slug}`} className="hover:text-ink">{c.name}</Link>{b ? <> / <Link href={`/dubai/buildings/${b.slug}`} className="hover:text-ink">{b.name}</Link></> : null} / {p.id}</nav>
      {p.isDemo ? <div className="mt-3 rounded-xl border border-fuchsia-200 bg-fuchsia-50 px-4 py-2.5 text-[13px] text-fuchsia-800"><strong>DEMO LISTING.</strong> This property, its price, agent and permit are fictional sample data used to demonstrate the platform.</div> : null}
      <div className="mt-4"><Gallery images={p.images.length ? p.images : ["photo-1512453979798-5ea266f8880c"]} alt={p.title} /></div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-10">
          <section>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-navy-50 px-2.5 py-1 text-[12px] font-semibold text-navy">{p.transaction === "sale" ? "For sale" : "For rent"}</span>
              {p.completion === "off-plan" ? <span className="rounded-full bg-gold-50 px-2.5 py-1 text-[12px] font-semibold text-gold-600">Off-plan</span> : null}
              {p.isDemo ? <DataBadge v="demo" /> : null}
              <span className="text-[12px] text-ink-400">Ref {p.id} · listed {fmtDate(p.listedAt)} · {fmtNum(views)} views</span>
            </div>
            <h1 className="h-display mt-3 text-[28px] md:text-[34px]">{p.title}</h1>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <div className="font-display text-[34px] font-semibold tracking-tight text-navy">{fmtAED(p.price)}{p.transaction === "rent" ? <span className="text-[16px] font-normal text-ink-400"> / year</span> : null}</div>
              {p.transaction === "rent" ? <span className="text-ink-500">≈ {fmtAED(p.price / 12)} / month · {p.chequesAccepted ?? 1} cheque{p.chequesAccepted === 1 ? "" : "s"}</span> : <span className="text-ink-500">AED {fmtNum(psf)} / sq ft</span>}
            </div>
            {hist.length > 1 && hist.at(-1)!.price < hist[0].price ? <p className="mt-1 text-[13px] text-emerald-700">Price reduced from {fmtAED(hist[0].price)} on {fmtDate(hist.at(-1)!.date)}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2"><SaveButton kind="property" id={p.id} /><ShareButton title={p.title} /><CompareToggle id={p.id} /></div>
          </section>

          <section>
            <SectionHeader title="Property information" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-line p-5 sm:grid-cols-3">
              {facts.map(([icon, k, v]) => <div key={k}><dt className="flex items-center gap-1.5 text-[12px] text-ink-400">{icon}{k}</dt><dd className="mt-0.5 text-[14px] font-medium">{v}</dd></div>)}
            </dl>
            <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed text-ink-700">{p.description}</p>
            {p.features.length ? <div className="mt-4 flex flex-wrap gap-2">{p.features.map((f) => <span key={f} className="rounded-full bg-mist px-3 py-1 text-[12.5px] text-ink-700">{f}</span>)}</div> : null}
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl border border-line p-4"><LayoutPanelTop className="h-5 w-5 text-navy" /><div className="text-[13px]"><div className="font-semibold">Floor plan</div><div className="text-ink-400">{p.floorPlan ? "Available on request from the agent (demo)" : "Not provided for this listing"}</div></div></div>
              <div className="flex items-center gap-3 rounded-2xl border border-line p-4"><Video className="h-5 w-5 text-navy" /><div className="text-[13px]"><div className="font-semibold">Video tour</div><div className="text-ink-400">{p.videoUrl ? <a className="link" href={p.videoUrl} target="_blank" rel="noreferrer">Watch</a> : "Not available"}</div></div></div>
            </div>
          </section>

          <section>
            <SectionHeader title="Financial information" sub="Estimates are derived from current asking data on this platform." />
            <div className="grid gap-3 sm:grid-cols-3">
              <Fin k={p.transaction === "sale" ? "Asking price" : "Asking annual rent"} v={fmtAED(p.price)} badge="indicative" />
              {p.transaction === "sale" ? (
                <>
                  <Fin k="Est. annual rent" v={fmtAED(estRent)} badge="estimated" sub={`Avg asking rent/sq ft in ${bst?.avgRentPsf ? "building" : "community"} × size`} />
                  <Fin k="Est. gross rental yield" v={fmtPct(gy)} badge="estimated" />
                  <Fin k="Est. service charges / yr" v={fmtAED(own.service)} badge={b?.serviceChargeVerification ?? "unavailable"} sub={b?.serviceChargePerSqft ? `AED ${b.serviceChargePerSqft}/sq ft` : "Not verified"} />
                  <Fin k="Est. annual ownership costs" v={fmtAED(own.total)} badge="estimated" sub="Service charge + maintenance (AED 3/sq ft)" />
                  <Fin k="Est. net yield" v={ny !== undefined ? fmtPct(ny) : "Insufficient data"} badge="estimated" sub="Before vacancy, fees, financing" />
                </>
              ) : (
                <>
                  <Fin k="Monthly equivalent" v={fmtAED(p.price / 12)} badge="indicative" />
                  <Fin k="Est. property value" v={fmtAED(estValue)} badge="estimated" sub="Avg asking sale price/sq ft × size" />
                  <Fin k="Rent / sq ft / yr" v={`AED ${fmtNum(psf)}`} badge="indicative" />
                </>
              )}
            </div>
            {p.transaction === "sale" ? (
              <div className="card mt-6 p-5">
                <div className="mb-4 font-display text-[18px] font-semibold">Investment calculator</div>
                <InvestmentCalculator compact initial={{ price: p.price, annualRent: estRent ?? 0, serviceCharges: Math.round(own.service ?? 0), maintenance: own.maintenance }} />
              </div>
            ) : null}
            <p className="mt-3 rounded-xl bg-mist p-3 text-[12px] text-ink-500"><strong>Disclaimer:</strong> Asking prices are not guaranteed or registered transaction values, and estimated rents, yields and costs are indicative only. Nothing here constitutes investment, financial or legal advice. Verify all details with DLD records and a RERA-licensed broker before transacting.</p>
          </section>

          <section>
            <SectionHeader title="Location" />
            <MiniMap community={communityFeature(c)} buildings={b ? [buildingFeature(b)] : []} listings={[listingFeature(p)]} center={p.location} zoom={15} height={340} selectedBuildingId={b?.id} />
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line p-4 text-[13px]"><div className="text-ink-400">Building</div><div className="font-semibold">{b ? <Link className="link" href={`/dubai/buildings/${b.slug}`}>{b.name}</Link> : "—"}</div>{dev ? <div className="text-[12px] text-ink-400">by {dev.name}</div> : null}</div>
              <div className="rounded-2xl border border-line p-4 text-[13px]"><div className="text-ink-400">Community</div><div className="font-semibold"><Link className="link" href={`/dubai/areas/${c.slug}`}>{c.name}</Link></div><div className="text-[12px] text-ink-400">{c.connectivity[0]}</div></div>
              <div className="rounded-2xl border border-line p-4 text-[13px]"><div className="flex items-center gap-1 text-ink-400"><TrainFront className="h-3.5 w-3.5" />Nearest metro</div><div className="font-semibold">{metro?.name}</div><div className="text-[12px] text-ink-400">≈ {metro?.d.toFixed(1)} km straight-line (approx.)</div></div>
            </div>
            <div className="mt-4"><div className="mb-2 text-[13px] font-semibold">Nearby schools, supermarkets & landmarks</div><NearbyList center={p.location} limit={10} /></div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          {agent ? (
            <div className="card p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-navy text-[15px] font-semibold text-gold-100">{agent.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
                <div><div className="font-semibold">{agent.name}</div><div className="text-[12.5px] text-ink-400">{agency?.name}</div></div>
              </div>
              <div className="mt-3 space-y-1 text-[12px] text-ink-500">
                <div>BRN: {agent.brn} · ORN: {agency?.orn}</div>
                <div>Permit (Trakheesi): {p.permitNumber ?? "—"} <DataBadge v={p.permitVerified ? "verified" : p.isDemo ? "demo" : "indicative"} label={p.permitVerified ? "Permit verified" : p.isDemo ? "Demo permit" : "Not yet verified"} className="ml-1" /></div>
                <div>Languages: {agent.languages.join(", ")}</div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <a href={`tel:${agent.phone}`} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-line text-[13px] font-medium hover:bg-mist"><Phone className="h-4 w-4" />Call</a>
                <a href={`https://wa.me/${agent.whatsapp}?text=${whatsappText}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#25D366] text-[13px] font-semibold text-white hover:opacity-90"><MessageCircle className="h-4 w-4" />WhatsApp</a>
                <a href={`mailto:${agent.email}?subject=${encodeURIComponent(`Enquiry: ${p.id}`)}&body=${whatsappText}`} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-line text-[13px] font-medium hover:bg-mist"><Mail className="h-4 w-4" />Email</a>
              </div>
              {agent.isDemo ? <p className="mt-2 text-[11px] text-ink-400">Demo contact details — phone numbers and emails are placeholders.</p> : null}
              <div className="mt-4 border-t border-line pt-4"><EnquiryForm propertyId={p.id} defaultMessage={`Hi, I'm interested in ${p.title} (Ref ${p.id}). Is it still available?`} /></div>
            </div>
          ) : null}
        </aside>
      </div>

      {similar.length ? (
        <section className="mt-16">
          <SectionHeader title={`Similar properties in ${c.name}`} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{similar.map((x) => <PropertyCard key={x.id} p={cardOf(x)} />)}</div>
        </section>
      ) : null}
    </div>
  );
}

function Fin({ k, v, sub, badge }: { k: string; v: string; sub?: string; badge: Verification }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex items-center justify-between gap-2"><span className="text-[12px] text-ink-400">{k}</span><DataBadge v={badge} /></div>
      <div className="mt-1 font-display text-[20px] font-semibold">{v}</div>
      {sub ? <div className="text-[11px] text-ink-400">{sub}</div> : null}
    </div>
  );
}
