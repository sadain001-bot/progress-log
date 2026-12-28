import type { Metadata } from "next";
import { SearchExperience } from "@/components/search/SearchExperience";
import { parseFilters } from "@/lib/search";
import { filterOptions } from "@/lib/server/options";
import { interpretQuery } from "@/lib/server/ai";

export const metadata: Metadata = { title: "Search Dubai Properties", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const nl = typeof sp.nl === "string" ? sp.nl.slice(0, 300) : undefined;
  if (nl) {
    const parsed = await interpretQuery(nl);
    return <SearchExperience basePath="/search" mode="any" initial={parsed.filters} options={filterOptions()} title={`Results for “${nl}”`} explanation={[...parsed.explanation, parsed.engine === "llm" ? "Interpreted by AI" : "Rule-based parser"]} />;
  }
  return <SearchExperience basePath="/search" mode="any" initial={parseFilters(sp)} options={filterOptions()} title={typeof sp.q === "string" ? `Search: ${sp.q}` : "All properties"} />;
}
