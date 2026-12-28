import type { Metadata } from "next";
import Link from "next/link";
import { SmartImage } from "@/components/ui/SmartImage";
import { DataBadge } from "@/components/ui/DataBadge";
import { Empty } from "@/components/ui/Card";
import { CompareRedirect, ClearCompare } from "@/components/misc/CompareRedirect";
import { db } from "@/lib/server/store";
import { buildingStats, communityStats, getBuildingById, getCommunityById } from "@/lib/server/repo";
import { CURATED_POIS } from "@/lib/data/developers";
import { distanceKm } from "@/lib/data/geo";
import { fmtAED, fmtNum, fmtPct, bedsLabel, titleCase } from "@/lib/format";
import type { LngLat } from "@/lib/types";

export const metadata: Metadata = { title: "Compare Properties", robots: { index: false } };
export const dynamic = "force-dynamic";

const nearest = (loc: LngLat, cat: string) => CURATED_POIS.filter((x) => x.category === cat).map((m) => ({ m, d: distanceKm(loc, m.location) })).sort((a, b) => a.d - b.d)[0];

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = ((await searchParams).ids ?? "").split(",").filter(Boolean).slice(0, 4);
  const props = ids.map((id) => db().properties.find((p) => p.id === id && p.status === "published")).filter((p): p is NonNullable<typeof p> => !!p);
  if (!props.length) return <div className="container py-16"><CompareRedirect /><Empty title="No properties selected" sub="Use the compare button on any property card to add up to 4 properties."><Link href="/buy" className="link">Browse properties →</Link></Empty></div>;
  const rows = props.map((p) => {
    const b = getBuildingById(p.buildingId);
    const c = getCommunityById(p.communityId)!;
    const rentPsf = (b ? buildingStats(b).avgRentPsf : undefined) ?? communityStats(c).avgRentPsf;
    return { p, b, c, estRent: p.transaction === "sale" && rentPsf ? rentPsf * p.sizeSqft : undefined, metro: nearest(p.location, "metro"), mall: nearest(p.location, "mall") };
  });
  const minPsf = Math.min(...rows.map((r) => r.p.price / r.p.sizeSqft));
  const spec: [string, (r: (typeof rows)[number]) => React.ReactNode][] = [
    ["Price", (r) => <span className="font-semibold">{fmtAED(r.p.price)}{r.p.transaction === "rent" ? " /yr" : ""}</span>],
    ["Type", (r) => `${titleCase(r.p.propertyType)} · ${r.p.transaction === "sale" ? "Sale" : "Rent"} · ${r.p.completion === "off-plan" ? "Off-plan" : "Ready"}`],
    ["Bedrooms / baths", (r) => `${bedsLabel(r.p.bedrooms)} · ${r.p.bathrooms} bath`],
    ["Size", (r) => `${fmtNum(r.p.sizeSqft)} sq ft`],
    ["Price per sq ft", (r) => <span className={r.p.price / r.p.sizeSqft === minPsf ? "font-semibold text-emerald-700" : ""}>AED {fmtNum(r.p.price / r.p.sizeSqft)}</span>],
    ["Building", (r) => (r.b ? <Link className="link" href={`/dubai/buildings/${r.b.slug}`}>{r.b.name}</Link> : "—")],
    ["Location", (r) => <Link className="link" href={`/dubai/areas/${r.c.slug}`}>{r.c.name}</Link>],
    ["Est. gross rental yield", (r) => (r.estRent ? <>{fmtPct((r.estRent / r.p.price) * 100)} <DataBadge v="estimated" /></> : "n/a")],
    ["Service charges", (r) => (r.b?.serviceChargePerSqft ? <>{fmtAED(r.b.serviceChargePerSqft * r.p.sizeSqft)}/yr <DataBadge v={r.b.serviceChargeVerification} /></> : "Not verified")],
    ["Amenities", (r) => r.b?.amenities.slice(0, 5).join(", ") || "—"],
    ["Nearest metro", (r) => `${r.metro.m.name} (~${r.metro.d.toFixed(1)} km)`],
    ["Nearest mall", (r) => `${r.mall.m.name} (~${r.mall.d.toFixed(1)} km)`],
    ["Furnishing / view", (r) => `${titleCase(r.p.furnishing)} · ${r.p.view ?? "—"}`],
  ];
  return (
    <div className="container py-10">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="h-display text-[34px]">Compare properties</h1><p className="text-ink-500">{props.length} of 4 selected · <DataBadge v="demo" className="align-middle" /></p></div><ClearCompare /></div>
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[760px] border-separate border-spacing-0 text-[13.5px]">
          <thead><tr><th className="w-44" />{rows.map((r) => <th key={r.p.id} className="p-2 text-left align-top"><Link href={`/dubai/property/${r.p.id}`} className="block"><SmartImage src={r.p.images[0]} alt={r.p.title} className="aspect-[4/3] rounded-xl" w={500} /><div className="mt-2 line-clamp-2 text-[13.5px] font-semibold hover:text-navy">{r.p.title}</div><div className="text-[11.5px] font-normal text-ink-400">{r.p.id}</div></Link></th>)}</tr></thead>
          <tbody>{spec.map(([k, f]) => <tr key={k}><td className="border-t border-line py-3 pr-3 text-ink-500">{k}</td>{rows.map((r) => <td key={r.p.id} className="border-t border-line p-3">{f(r)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="mt-4 text-[12px] text-ink-400">Distances are approximate straight-line distances to well-known places. Yields are estimates from asking data, not guaranteed returns.</p>
    </div>
  );
}
