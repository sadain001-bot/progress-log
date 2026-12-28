import type { Metadata } from "next";
import { Assistant } from "@/components/misc/Assistant";
import { Recommender } from "@/components/misc/Recommender";
import { aiEnabled } from "@/lib/server/ai";
import { db } from "@/lib/server/store";

export const metadata: Metadata = { title: "AI Area Assistant & Property Recommendations", description: "Ask questions about Dubai communities and get answers grounded in platform data, plus personalised property recommendations." };
export const dynamic = "force-dynamic";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <div className="container py-10">
      <div className="eyebrow">Intelligence</div>
      <h1 className="h-display mt-2 text-[36px]">AI area assistant</h1>
      <p className="mt-2 max-w-2xl text-ink-500">Answers use only this platform&apos;s data and flag estimates and missing information. Engine: <strong>{aiEnabled() ? "Claude (Anthropic) with rule-based fallback" : "rule-based (set ANTHROPIC_API_KEY to enable Claude)"}</strong>.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
        <Assistant initial={q?.slice(0, 300)} />
        <Recommender communities={db().communities.map((c) => ({ slug: c.slug, name: c.name }))} />
      </div>
    </div>
  );
}
