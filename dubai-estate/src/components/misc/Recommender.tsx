"use client";
import { useState } from "react";
import Link from "next/link";
import type { CardDTO } from "@/lib/dto";
import { fmtAED, bedsLabel } from "@/lib/format";
import { SmartImage } from "../ui/SmartImage";

export function Recommender({ communities }: { communities: { slug: string; name: string }[] }) {
  const [res, setRes] = useState<{ card: CardDTO; score: number; reasons: string[] }[] | null>(null);
  const [busy, setBusy] = useState(false);
  async function run(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    const beds = fd.get("beds") as string, area = fd.get("area") as string;
    const r = await fetch("/api/recommendations", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ budget: Number(fd.get("budget")), transaction: fd.get("tx"), beds: beds === "" ? undefined : Number(beds), communities: area ? [area] : undefined, objective: fd.get("objective") }) });
    setRes((await r.json()).items ?? []);
    setBusy(false);
  }
  return (
    <div className="card p-5">
      <div className="font-display text-[18px] font-semibold">Property recommendations</div>
      <p className="text-[13px] text-ink-400">Transparent scoring by budget, location, bedrooms and objective.</p>
      <form onSubmit={run} className="mt-4 grid grid-cols-2 gap-3">
        <label><span className="label">I want to</span><select name="tx" className="input"><option value="sale">Buy</option><option value="rent">Rent</option></select></label>
        <label><span className="label">Budget (AED)</span><input name="budget" type="number" min={1} defaultValue={2000000} required className="input" /></label>
        <label><span className="label">Bedrooms</span><select name="beds" className="input"><option value="">Any</option><option value="0">Studio</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4+</option></select></label>
        <label><span className="label">Preferred area</span><select name="area" className="input"><option value="">Any</option>{communities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
        <label className="col-span-2"><span className="label">Objective</span><select name="objective" className="input"><option value="balanced">Balanced</option><option value="yield">Rental income (yield)</option><option value="growth">Capital growth</option><option value="live">Live in / end-user</option></select></label>
        <button disabled={busy} className="col-span-2 h-11 rounded-xl bg-navy text-[14px] font-semibold text-white disabled:opacity-60">{busy ? "Finding…" : "Recommend properties"}</button>
      </form>
      {res ? (
        <ul className="mt-5 space-y-3">
          {res.length ? res.map(({ card, score, reasons }) => (
            <li key={card.id}><Link href={`/dubai/property/${card.id}`} className="flex gap-3 rounded-xl border border-line p-2.5 hover:bg-mist">
              <SmartImage src={card.image} alt={card.title} className="h-16 w-20 shrink-0 rounded-lg" w={200} />
              <div className="min-w-0 text-[13px]"><div className="font-semibold">{fmtAED(card.price)} · {bedsLabel(card.beds)} · {card.community}</div><div className="truncate text-ink-400">{card.building} · score {score}</div><div className="mt-0.5 text-[11.5px] text-emerald-700">{reasons.slice(0, 3).join(" · ")}</div></div>
            </Link></li>
          )) : <li className="text-[13px] text-ink-400">No matches — try a higher budget or different area.</li>}
        </ul>
      ) : null}
    </div>
  );
}
