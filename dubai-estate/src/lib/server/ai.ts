/**
 * AI layer (optional). With ANTHROPIC_API_KEY set, natural-language search and the area
 * assistant use Claude (Anthropic SDK, structured outputs, server-side refusal fallbacks).
 * Without a key — or on any error/refusal — the deterministic rule-based engines are used.
 * Answers are grounded ONLY in platform data passed in the prompt.
 */
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { parseNaturalQuery, type Filters } from "../search";
import { db } from "./store";
import { buildingStats, communityStats } from "./repo";
import { fmtAED, fmtPct } from "../format";

const MODEL = process.env.AI_MODEL || "claude-opus-5-5";
export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY && process.env.AI_DISABLED !== "true";

let _client: Anthropic | null = null;
const client = () => (_client ??= new Anthropic({ timeout: 30_000, maxRetries: 1 }));

const FilterSchema = z.object({
  transaction: z.enum(["sale", "rent", "any"]),
  communitySlug: z.string().describe("Slug from the provided list, or empty string"),
  propertyTypes: z.array(z.enum(["apartment", "villa", "townhouse", "penthouse", "commercial"])),
  bedrooms: z.array(z.number().int()).describe("0 = studio, 4 = 4+; empty for any"),
  minPrice: z.number().describe("AED, 0 if none"),
  maxPrice: z.number().describe("AED, 0 if none. For rent, ANNUAL amount"),
  completion: z.enum(["ready", "off-plan", "any"]),
  furnishing: z.enum(["furnished", "unfurnished", "any"]),
  prioritiseYield: z.boolean(),
  explanation: z.array(z.string()).describe("Short human-readable list of the filters applied"),
});

export async function interpretQuery(text: string): Promise<{ filters: Filters; explanation: string[]; engine: "llm" | "rules" }> {
  const s = db();
  const rules = parseNaturalQuery(text, { communities: s.communities, buildings: s.buildings, developers: s.developers });
  if (!aiEnabled()) return { ...rules, engine: "rules" };
  try {
    const res = await client().beta.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(FilterSchema) },
      system: `You convert Dubai property search requests into filters. Valid community slugs: ${s.communities.map((c) => `${c.slug} (${c.name})`).join(", ")}. Aliases: JVC=jumeirah-village-circle, JLT=jumeirah-lake-towers, DSO=dubai-silicon-oasis. Convert "1.3M" to 1300000. Monthly rent budgets must be multiplied by 12. Only set filters the user actually stated.`,
      messages: [{ role: "user", content: text.slice(0, 300) }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { ...rules, engine: "rules" };
    const o = res.parsed_output;
    const beds = o.bedrooms.filter((b) => b >= 0 && b <= 4);
    return {
      engine: "llm",
      explanation: o.explanation.slice(0, 8),
      filters: {
        transaction: o.transaction === "any" ? undefined : o.transaction,
        community: s.communities.some((c) => c.slug === o.communitySlug) ? o.communitySlug : undefined,
        types: o.propertyTypes.length ? o.propertyTypes : undefined,
        beds: beds.length ? beds : undefined,
        minPrice: o.minPrice > 0 ? o.minPrice : undefined,
        maxPrice: o.maxPrice > 0 ? o.maxPrice : undefined,
        completion: o.completion === "any" ? undefined : o.completion,
        furnishing: o.furnishing === "any" ? undefined : o.furnishing,
        sort: o.prioritiseYield ? "yield-desc" : undefined,
        minYield: o.prioritiseYield ? 6.5 : undefined,
      },
    };
  } catch (e) {
    console.warn("[ai] interpretQuery fell back to rules:", (e as Error).message);
    return { ...rules, engine: "rules" };
  }
}

export function platformFacts() {
  const s = db();
  return {
    dataNotice: "All listing-derived figures are ASKING prices from the platform's DEMO dataset (fictional). No DLD transaction data is connected. Yields are ESTIMATES (asking rent ÷ asking price).",
    communities: s.communities.map((c) => {
      const st = communityStats(c);
      return {
        name: c.name, slug: c.slug, lifestyle: c.lifestyle, rentalDemand: c.investment.rentalDemand,
        avgAskingSalePrice: st.avgSalePrice && Math.round(st.avgSalePrice), avgAskingSalePsf: st.avgSalePsf && Math.round(st.avgSalePsf),
        avgAskingAnnualRent: st.avgAnnualRent && Math.round(st.avgAnnualRent), estGrossYieldPct: st.estGrossYield && +st.estGrossYield.toFixed(2),
        minSalePrice: st.minSalePrice, saleListings: st.saleCount, rentListings: st.rentCount,
        highlights: c.investment.highlights, risks: c.investment.risks, transport: c.transport,
        buildings: s.buildings.filter((b) => b.communityId === c.id).map((b) => {
          const bs = buildingStats(b);
          return { name: b.name, demo: true, status: b.completionStatus, estGrossYieldPct: bs.estGrossYield && +bs.estGrossYield.toFixed(2), avgAskingSalePsf: bs.avgSalePsf && Math.round(bs.avgSalePsf), sale: bs.saleCount, rent: bs.rentCount };
        }),
      };
    }),
  };
}

export interface AssistantAnswer { answer: string; engine: "llm" | "rules"; sources: string[]; caveats: string[] }

const AnswerSchema = z.object({
  answer: z.string().describe("Concise answer in plain text with short paragraphs or '- ' bullet lines. Max ~180 words."),
  communitiesReferenced: z.array(z.string()).describe("Community slugs used"),
  caveats: z.array(z.string()).describe("Estimates used, missing data, demo-data warnings"),
});

export async function answerQuestion(question: string): Promise<AssistantAnswer> {
  const facts = platformFacts();
  if (aiEnabled()) {
    try {
      const res = await client().beta.messages.parse({
        model: MODEL,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low", format: betaZodOutputFormat(AnswerSchema) },
        system: "You are a Dubai real estate data assistant on a property platform. Answer ONLY from the JSON platform data provided. Never invent prices, transactions, or building facts. State clearly which figures are asking-price based, which are estimates, and what data is missing. Do not give personalised investment advice — present data and considerations. If the question cannot be answered from the data, say so.",
        messages: [{ role: "user", content: `<platform_data>${JSON.stringify(facts)}</platform_data>\n\nQuestion: ${question.slice(0, 500)}` }],
      });
      if (res.stop_reason !== "refusal" && res.parsed_output) {
        const o = res.parsed_output;
        return { answer: o.answer, engine: "llm", sources: o.communitiesReferenced, caveats: [...o.caveats, facts.dataNotice] };
      }
    } catch (e) {
      console.warn("[ai] answerQuestion fell back to rules:", (e as Error).message);
    }
  }
  return ruleAnswer(question, facts);
}

/** Deterministic, data-grounded answers for common question patterns. */
function ruleAnswer(q: string, facts: ReturnType<typeof platformFacts>): AssistantAnswer {
  const t = q.toLowerCase();
  const aliases: Record<string, string> = { jvc: "jumeirah-village-circle", jlt: "jumeirah-lake-towers", dso: "dubai-silicon-oasis", marina: "dubai-marina", downtown: "downtown-dubai", palm: "palm-jumeirah", "dubai hills": "dubai-hills-estate", creek: "dubai-creek-harbour" };
  const found = facts.communities.filter((c) => t.includes(c.name.toLowerCase()) || Object.entries(aliases).some(([k, v]) => v === c.slug && new RegExp(`\\b${k}\\b`).test(t)));
  const caveats = [facts.dataNotice];
  const line = (c: (typeof facts.communities)[number]) => `- ${c.name}: avg asking ${fmtAED(c.avgAskingSalePsf)}/sq ft, avg asking rent ${fmtAED(c.avgAskingAnnualRent)}/yr, est. gross yield ${fmtPct(c.estGrossYieldPct)}, rental demand ${c.rentalDemand}, ${c.saleListings} for sale / ${c.rentListings} for rent.`;

  if (found.length >= 2 || /\bcompare|vs\.?|versus\b/.test(t)) {
    const list = found.length >= 2 ? found : facts.communities.slice(0, 3);
    const best = [...list].sort((a, b) => (b.estGrossYieldPct ?? 0) - (a.estGrossYieldPct ?? 0))[0];
    const cheapest = [...list].sort((a, b) => (a.avgAskingSalePsf ?? 1e9) - (b.avgAskingSalePsf ?? 1e9))[0];
    return { engine: "rules", sources: list.map((c) => c.slug), caveats, answer: `Comparison based on platform asking data:\n${list.map(line).join("\n")}\n\nOn these figures ${best.name} shows the highest estimated gross yield and ${cheapest.name} the lowest entry price per sq ft. Yields are gross estimates before service charges, vacancy and fees.` };
  }
  if (found.length === 1) {
    const c = found[0];
    if (/building|tower|which/.test(t) && /yield|rent|return/.test(t)) {
      const b = c.buildings.filter((x) => x.estGrossYieldPct).sort((a, b2) => (b2.estGrossYieldPct ?? 0) - (a.estGrossYieldPct ?? 0));
      return { engine: "rules", sources: [c.slug], caveats: [...caveats, "Buildings listed are DEMO buildings; off-plan buildings have no rental listings, so no yield estimate."], answer: b.length ? `Buildings in ${c.name} ranked by estimated gross yield (asking data):\n${b.map((x) => `- ${x.name} (DEMO): ${fmtPct(x.estGrossYieldPct)}, avg ${fmtAED(x.avgAskingSalePsf)}/sq ft, ${x.sale} for sale, ${x.rent} for rent`).join("\n")}` : `There is not enough rental listing data in ${c.name} to estimate building-level yields.` };
    }
    return { engine: "rules", sources: [c.slug], caveats, answer: `${c.name} — what the platform data shows:\n${line(c)}\n\nPotential strengths:\n${c.highlights.map((h) => `- ${h}`).join("\n")}\n\nRisks and considerations:\n${c.risks.map((r) => `- ${r}`).join("\n")}\n\nWhether it suits you depends on your horizon, financing and income vs. growth objective. This is information, not investment advice.` };
  }
  if (/yield|return|invest|rental/.test(t)) {
    const top = [...facts.communities].filter((c) => c.estGrossYieldPct).sort((a, b) => (b.estGrossYieldPct ?? 0) - (a.estGrossYieldPct ?? 0)).slice(0, 5);
    return { engine: "rules", sources: top.map((c) => c.slug), caveats, answer: `Highest estimated gross yields on the platform (asking data):\n${top.map(line).join("\n")}\n\nHigher yields often come with lower capital-growth expectations or more supply risk — review each area's risks.` };
  }
  if (/cheap|afford|budget|lowest|entry/.test(t)) {
    const low = [...facts.communities].filter((c) => c.avgAskingSalePsf).sort((a, b) => (a.avgAskingSalePsf ?? 0) - (b.avgAskingSalePsf ?? 0)).slice(0, 5);
    return { engine: "rules", sources: low.map((c) => c.slug), caveats, answer: `Most affordable communities by average asking price per sq ft:\n${low.map((c) => `- ${c.name}: ${fmtAED(c.avgAskingSalePsf)}/sq ft (lowest listing ${fmtAED(c.minSalePrice)})`).join("\n")}` };
  }
  return { engine: "rules", sources: [], caveats, answer: "I can answer questions about communities, prices, rents, yields and buildings using platform data — e.g. “Is Dubai South a good area for investment?”, “Which buildings in JVC have better rental yields?” or “Compare Business Bay and Dubai Marina.” Please mention a community by name." };
}
