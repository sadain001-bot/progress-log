import Link from "next/link";
import { ArrowRight, Building, Home as HomeIcon, Hammer, KeyRound, Briefcase, Gem, Trees, Map as MapIcon } from "lucide-react";
import { HeroSearch } from "@/components/search/HeroSearch";
import { PropertyCard } from "@/components/PropertyCard";
import { SmartImage } from "@/components/ui/SmartImage";
import { SectionHeader, Stat } from "@/components/ui/Card";
import { SourceNote, DataBadge } from "@/components/ui/DataBadge";
import { TrendChart } from "@/components/charts/Charts";
import { db } from "@/lib/server/store";
import { cardOf, communityStats, published, seriesFor } from "@/lib/server/repo";
import { askingStats } from "@/lib/stats";
import { fmtAED, fmtPct, fmtNum } from "@/lib/format";
import { IMAGES } from "@/lib/data/communities";

export const dynamic = "force-dynamic";

const QUICK = [
  { label: "Apartments for Sale", href: "/buy?types=apartment", Icon: Building },
  { label: "Apartments for Rent", href: "/rent?types=apartment", Icon: KeyRound },
  { label: "Villas for Sale", href: "/buy?types=villa", Icon: HomeIcon },
  { label: "Townhouses", href: "/buy?types=townhouse", Icon: Trees },
  { label: "Off-plan Properties", href: "/buy?completion=off-plan", Icon: Hammer },
  { label: "Ready Properties", href: "/buy?completion=ready", Icon: KeyRound },
  { label: "Commercial Properties", href: "/buy?types=commercial", Icon: Briefcase },
  { label: "Luxury Properties", href: "/buy?minPrice=5000000&sort=price-desc", Icon: Gem },
];

export default function HomePage() {
  const s = db();
  const all = published();
  const city = askingStats(all);
  const featured = [...all].filter((p) => p.transaction === "sale").sort((a, b) => b.views - a.views).slice(0, 4).map(cardOf);
  const featuredRent = [...all].filter((p) => p.transaction === "rent").sort((a, b) => b.views - a.views).slice(0, 4).map(cardOf);
  const citySeries = seriesFor("city", "dubai");
  const mostSearched = [...s.communities].map((c) => ({ c, v: s.properties.filter((p) => p.communityId === c.id).reduce((a, p) => a + p.views, 0) })).sort((a, b) => b.v - a.v).slice(0, 5);
  const newProjects = s.projects.filter((p) => p.status === "under-construction" || p.status === "launched").slice(0, 4);

  return (
    <>
      <section className="relative overflow-hidden">
        <SmartImage src={IMAGES.skyline} alt="Dubai skyline" className="absolute inset-0 h-full w-full" w={2000} priority />
        <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-white/85 to-white" />
        <div className="container relative pb-16 pt-16 md:pb-24 md:pt-24">
          <div className="eyebrow">Dubai real estate intelligence</div>
          <h1 className="h-display mt-3 max-w-3xl text-[40px] leading-[1.05] md:text-[60px]">Discover Dubai Real Estate.<br /><span className="text-navy-500">Beyond the Listing.</span></h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-ink-500">Explore properties, communities, buildings, prices, rental opportunities and investment insights across Dubai.</p>
          <div className="mt-8"><HeroSearch /></div>
          <div className="mt-6 flex flex-wrap gap-2">{QUICK.map(({ label, href, Icon }) => <Link key={label} href={href} className="chip bg-white/90 backdrop-blur"><Icon className="h-3.5 w-3.5 text-gold-600" />{label}</Link>)}</div>
        </div>
      </section>

      <section className="container">
        <Link href="/map" className="group relative block overflow-hidden rounded-[28px] bg-navy-900 text-white">
          <SmartImage src={IMAGES.marina} alt="Dubai Marina" className="absolute inset-0 h-full w-full opacity-40 transition duration-700 group-hover:scale-105" w={1800} />
          <div className="relative grid gap-6 p-8 md:grid-cols-[1.4fr_1fr] md:p-12">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-100">The interactive Dubai map</div>
              <h2 className="mt-3 font-display text-[28px] font-semibold leading-tight tracking-tight md:text-[38px]">Select a community. See every building.<br />Open any apartment.</h2>
              <p className="mt-3 max-w-xl text-[15px] text-white/75">A real OpenStreetMap-based map of Dubai with community outlines, building markers, clustered listings and live filters — prices, rents and yields update as you explore.</p>
              <span className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-[14px] font-semibold text-navy"><MapIcon className="h-4 w-4" /> Open the map <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
            </div>
            <div className="grid grid-cols-2 gap-3 self-end">
              {[["Communities", s.communities.length], ["Buildings", s.buildings.length], ["Live listings", all.length], ["Developers", s.developers.length]].map(([k, v]) => <div key={k} className="rounded-2xl bg-white/10 p-4 backdrop-blur"><div className="text-[12px] text-white/60">{k}</div><div className="font-display text-[26px] font-semibold">{v}</div></div>)}
            </div>
          </div>
        </Link>
      </section>

      <section className="container mt-20">
        <SectionHeader eyebrow="Market snapshot" title="Dubai at a glance" sub="Computed live from asking prices on this platform. Asking prices are not registered transaction values — official DLD transaction data is shown only when an authorised feed is connected." action={<Link href="/insights" className="link text-[14px] font-medium">Full market insights →</Link>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat accent label="Avg. asking sale price / sq ft" value={fmtAED(city.avgSalePsf)} sub={`${city.saleCount} sale listings`} />
          <Stat label="Avg. asking annual rent" value={fmtAED(city.avgAnnualRent)} sub={`${city.rentCount} rental listings`} />
          <Stat label="Est. gross rental yield" value={fmtPct(city.estGrossYield)} sub="Asking rent ÷ asking price, per sq ft" />
          <Stat label="Registered transactions" value={<span className="text-ink-300">Not connected</span>} sub={<DataBadge v="unavailable" label="Requires DLD feed" />} />
        </div>
        <SourceNote source="Platform listings (DEMO dataset)" period={`Live · ${new Date().toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`} v="demo" />
        <div className="mt-6 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="card p-5">
            <div className="flex items-center justify-between"><div className="font-display text-[16px] font-semibold">City asking price trend (AED / sq ft)</div><DataBadge v="demo" /></div>
            {citySeries ? <TrendChart data={citySeries.points} x="period" series={[{ key: "avgSalePsf", label: "Avg asking AED/sq ft" }]} area unit="AED " /> : null}
            <SourceNote source="DEMO historical series — illustrative only, not real market data" period="2023-Q4 to 2026-Q3" v="demo" />
          </div>
          <div className="grid gap-4">
            <div className="card p-5">
              <div className="font-display text-[16px] font-semibold">Most viewed communities</div>
              <ol className="mt-3 space-y-2">{mostSearched.map(({ c, v }, i) => <li key={c.id}><Link href={`/dubai/areas/${c.slug}`} className="flex items-center gap-3 text-[14px] hover:text-navy"><span className="grid h-6 w-6 place-items-center rounded-full bg-mist text-[11px] font-semibold">{i + 1}</span>{c.name}<span className="ml-auto text-[12px] text-ink-400">{fmtNum(v)} views</span></Link></li>)}</ol>
              <SourceNote source="Platform analytics (demo traffic)" period="Last 90 days" v="demo" />
            </div>
            <div className="card p-5">
              <div className="font-display text-[16px] font-semibold">Newly launched projects</div>
              <ul className="mt-3 space-y-2">{newProjects.map((p) => <li key={p.id}><Link href={`/dubai/projects/${p.slug}`} className="flex items-center justify-between text-[14px] hover:text-navy">{p.name}<span className="text-[12px] text-ink-400">Handover {p.handoverYear}</span></Link></li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container mt-20">
        <SectionHeader eyebrow="Communities" title="Featured areas" sub="Every community has its own intelligence page: prices, rents, yields, facilities, buildings and investment considerations." action={<Link href="/dubai/areas" className="link text-[14px] font-medium">All areas →</Link>} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {s.communities.filter((c) => c.featured).map((c) => {
            const st = communityStats(c);
            return (
              <Link key={c.id} href={`/dubai/areas/${c.slug}`} className="group relative overflow-hidden rounded-2xl">
                <SmartImage src={c.image} alt={c.name} className="aspect-[4/3] transition duration-500 group-hover:scale-105" w={700} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute bottom-0 p-3.5 text-white">
                  <div className="font-display text-[15.5px] font-semibold leading-tight">{c.name}</div>
                  <div className="mt-0.5 text-[11.5px] text-white/75">{st.avgSalePsf ? `AED ${fmtNum(st.avgSalePsf)}/sq ft · ` : ""}{st.saleCount + st.rentCount} listings</div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="container mt-20">
        <SectionHeader eyebrow="Featured" title="Properties for sale" action={<Link href="/buy" className="link text-[14px] font-medium">Browse all →</Link>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featured.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
        <div className="mt-12">
          <SectionHeader title="Properties for rent" action={<Link href="/rent" className="link text-[14px] font-medium">Browse rentals →</Link>} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{featuredRent.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
        </div>
      </section>

      <section className="container mt-20 grid gap-4 md:grid-cols-3">
        {[
          { t: "Investment calculator", d: "Mortgage, gross & net yield, cash flow and full acquisition costs (DLD, agency, mortgage registration).", h: "/calculator" },
          { t: "Compare communities", d: "Dubai South vs JVC vs Business Bay — prices, rents, yields and trends side by side.", h: "/insights?compare=dubai-south,jumeirah-village-circle,business-bay" },
          { t: "AI area assistant", d: "Ask “Is Dubai South good for investment?” and get an answer grounded in platform data — with estimates flagged.", h: "/assistant" },
        ].map((x) => (
          <Link key={x.t} href={x.h} className="card group p-6 transition hover:shadow-lift">
            <div className="font-display text-[18px] font-semibold">{x.t}</div>
            <p className="mt-2 text-[14px] text-ink-500">{x.d}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-[13.5px] font-semibold text-navy">Open <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </section>
    </>
  );
}
