import type { SavedSearch } from "../types";
import { parseFilters } from "../search";
import { searchProperties, cardOf } from "./repo";

/** Price-alert engine: new matches since last check + price reductions on matches. */
export function alertsFor(ss: SavedSearch) {
  const { all } = searchProperties({ ...parseFilters(ss.query), pageSize: 500 });
  const since = ss.lastCheckedAt;
  const newMatches = all.filter((p) => p.listedAt > since);
  const priceDrops = all.filter((p) => {
    const h = p.priceHistory;
    return h.length > 1 && h[h.length - 1].date > since && h[h.length - 1].price < h[h.length - 2].price;
  });
  return { total: all.length, newMatches: newMatches.slice(0, 6).map(cardOf), newCount: newMatches.length, priceDrops: priceDrops.slice(0, 6).map(cardOf), dropCount: priceDrops.length };
}
