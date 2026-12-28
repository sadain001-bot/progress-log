import type { Metadata } from "next";
import { SearchExperience } from "@/components/search/SearchExperience";
import { parseFilters } from "@/lib/search";
import { filterOptions } from "@/lib/server/options";

export const metadata: Metadata = { title: "Properties for Rent in Dubai", description: "Find apartments, villas and townhouses for rent in Dubai — filter by annual or monthly budget, furnishing and move-in date.", alternates: { canonical: "/rent" } };
export const dynamic = "force-dynamic";

export default async function RentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <SearchExperience basePath="/rent" mode="rent" initial={parseFilters(await searchParams)} options={filterOptions()} title="Properties for rent in Dubai" />;
}
