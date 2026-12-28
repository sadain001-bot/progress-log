import { db } from "./store";
import type { FilterOptions } from "@/components/search/FilterBar";

export function filterOptions(): FilterOptions {
  const s = db();
  return {
    communities: s.communities.map((c) => ({ slug: c.slug, name: c.name })).sort((a, b) => a.name.localeCompare(b.name)),
    buildings: s.buildings.map((b) => ({ slug: b.slug, name: b.name, communitySlug: s.communities.find((c) => c.id === b.communityId)?.slug ?? "" })).sort((a, b) => a.name.localeCompare(b.name)),
    developers: s.developers.filter((d) => s.properties.some((p) => p.developerId === d.id)).map((d) => ({ slug: d.slug, name: d.name })),
  };
}
