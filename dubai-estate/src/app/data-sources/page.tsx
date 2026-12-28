import type { Metadata } from "next";
import { DataBadge } from "@/components/ui/DataBadge";
import { DATA_SOURCES } from "@/lib/data/developers";
import type { Verification } from "@/lib/types";

export const metadata: Metadata = { title: "Data Sources & Methodology", alternates: { canonical: "/data-sources" } };
const STATUS: Record<string, string> = { active: "Active", "integration-ready": "Integration ready", "requires-agreement": "Requires authorised access", demo: "Demo only" };
const LEVELS: [Verification, string][] = [["verified", "Confirmed against an official or licensed source (e.g. DLD registered transaction, verified permit)."], ["indicative", "Derived from live asking prices on the platform or public information. Not a transaction value."], ["estimated", "Calculated by the platform (e.g. gross yield = asking rent ÷ asking price; approximate boundaries)."], ["demo", "Fictional sample data used to demonstrate features. Not real."], ["unavailable", "We do not hold reliable data and do not show a number."]];

export default function DataSources() {
  return (
    <div className="container max-w-4xl py-14">
      <div className="eyebrow">Transparency</div>
      <h1 className="h-display mt-2 text-[36px]">Data sources & methodology</h1>
      <h2 className="mt-10 font-display text-[22px] font-semibold">Reliability labels</h2>
      <ul className="mt-4 space-y-3">{LEVELS.map(([v, d]) => <li key={v} className="flex gap-3"><DataBadge v={v} className="mt-0.5 shrink-0" /><span className="text-[14.5px] text-ink-700">{d}</span></li>)}</ul>
      <h2 className="mt-10 font-display text-[22px] font-semibold">Sources</h2>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px] text-[13.5px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-3 font-medium">Source</th><th className="font-medium">Type</th><th className="font-medium">Status</th><th className="font-medium">Licence / terms</th></tr></thead>
          <tbody>{DATA_SOURCES.map((d) => <tr key={d.id} className="border-t border-line align-top"><td className="p-3"><div className="font-medium">{d.name}</div><div className="text-[12.5px] text-ink-500">{d.description}</div></td><td className="p-3">{d.kind}</td><td className="p-3">{STATUS[d.status]}</td><td className="p-3 text-[12.5px]">{d.licence}</td></tr>)}</tbody>
        </table>
      </div>
      <h2 className="mt-10 font-display text-[22px] font-semibold">Methodology</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-[14.5px] text-ink-700">
        <li><b>Average asking price / rent</b>: arithmetic mean of published listings (commercial excluded) in scope.</li>
        <li><b>Price per sq ft</b>: mean of (price ÷ built-up area) across listings.</li>
        <li><b>Estimated gross yield</b>: average asking rent per sq ft ÷ average asking sale price per sq ft × 100.</li>
        <li><b>Net yield</b>: (annual rent − service charges − maintenance − other costs) ÷ price × 100; mortgage interest excluded.</li>
        <li><b>Historical trends</b>: in this build, DEMO series. In production, sourced from stored monthly snapshots of asking data and — separately — DLD registered transactions; the two are never blended.</li>
        <li><b>Community boundaries</b>: approximate outlines around real community centres until official GeoJSON (Dubai Municipality / DLD) is imported.</li>
        <li><b>Nearby facilities</b>: OpenStreetMap via Overpass API (ODbL), straight-line distances; curated fallback list when unavailable.</li>
      </ul>
      <h2 className="mt-10 font-display text-[22px] font-semibold">What we do not do</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-[14.5px] text-ink-700"><li>Scrape third-party portals or bypass access restrictions.</li><li>Assume unofficial APIs exist, or invent listings, transactions or building specifications.</li><li>Publish unverified listings as verified, or imply developer partnerships that do not exist.</li></ul>
    </div>
  );
}
