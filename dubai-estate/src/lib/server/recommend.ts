import { published, cardOf, yieldByCommunity } from "./repo";
import { db } from "./store";

export interface RecoInput { budget: number; transaction: "sale" | "rent"; beds?: number; communities?: string[]; objective: "yield" | "growth" | "live" | "balanced" }

/** Transparent scoring model — each recommendation lists why it scored well. */
export function recommend(i: RecoInput, limit = 8) {
  const s = db();
  const yields = yieldByCommunity();
  return published().filter((p) => p.transaction === i.transaction && p.price <= i.budget * 1.05 && p.propertyType !== "commercial").map((p) => {
    const c = s.communities.find((x) => x.id === p.communityId)!;
    const reasons: string[] = [];
    let score = (1 - Math.abs(i.budget - p.price) / i.budget) * 30;
    if (p.price <= i.budget) reasons.push("Within budget");
    if (i.beds !== undefined) { if (p.bedrooms === i.beds || (i.beds === 4 && p.bedrooms >= 4)) { score += 25; reasons.push(`${i.beds === 0 ? "Studio" : `${i.beds} bed`} as requested`); } else score -= 15; }
    if (i.communities?.length) { if (i.communities.includes(c.slug)) { score += 25; reasons.push(`In preferred area (${c.name})`); } else score -= 10; }
    const y = yields[c.slug] ?? 0;
    if (i.objective === "yield" || i.objective === "balanced") { score += (y - 5) * (i.objective === "yield" ? 8 : 4); if (y >= 7) reasons.push(`High est. area yield (${y.toFixed(1)}%)`); }
    if (i.objective === "growth") { const ser = s.marketSeries.find((m) => m.scopeId === c.id); if (ser?.points.length) { const g = (ser.points.at(-1)!.avgSalePsf / ser.points[0].avgSalePsf - 1) * 100; score += g; if (g > 25) reasons.push(`Strong demo price trend (+${g.toFixed(0)}%)`); } }
    if (i.objective === "live") { if (c.lifestyle === "family" || c.lifestyle === "waterfront") { score += 10; reasons.push(`${c.lifestyle} community`); } if (p.completion === "ready") { score += 8; reasons.push("Ready to move in"); } }
    if (p.priceHistory.length > 1) { score += 4; reasons.push("Recently reduced"); }
    return { card: cardOf(p), score: Math.round(score), reasons };
  }).sort((a, b) => b.score - a.score).slice(0, limit);
}
