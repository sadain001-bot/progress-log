import type { Metadata } from "next";
import { SearchExperience } from "@/components/search/SearchExperience";
import { parseFilters } from "@/lib/search";
import { filterOptions } from "@/lib/server/options";

export const metadata: Metadata = { title: "Properties for Sale in Dubai", description: "Search apartments, villas, townhouses and off-plan properties for sale across Dubai with price-per-sq-ft and yield insights.", alternates: { canonical: "/buy" } };
export const dynamic = "force-dynamic";

export default async function BuyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <SearchExperience basePath="/buy" mode="sale" initial={parseFilters(await searchParams)} options={filterOptions()} title="Properties for sale in Dubai" />;
}
