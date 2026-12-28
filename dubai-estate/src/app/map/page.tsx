import type { Metadata } from "next";
import { MapExplorer } from "@/components/map/MapExplorer";
import { parseFilters } from "@/lib/search";
import { filterOptions } from "@/lib/server/options";

export const metadata: Metadata = { title: "Interactive Dubai Property Map", description: "Explore Dubai on a real map: community boundaries, buildings, clustered listings, prices, rents and yields with live filters.", alternates: { canonical: "/map" } };
export const dynamic = "force-dynamic";

export default async function MapPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <MapExplorer options={filterOptions()} initial={{ filters: parseFilters(sp), area: typeof sp.area === "string" ? sp.area : undefined, building: typeof sp.building_sel === "string" ? sp.building_sel : undefined }} />;
}
