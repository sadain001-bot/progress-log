"use client";
import Link from "next/link";
import { Heart, BedDouble, Bath, Ruler, GitCompare, TrendingDown } from "lucide-react";
import { SmartImage } from "./ui/SmartImage";
import { DemoTag } from "./ui/DataBadge";
import { useClientState } from "./layout/ClientState";
import { fmtAED, fmtNum, bedsLabel, cn } from "@/lib/format";
import type { CardDTO } from "@/lib/dto";

export function PropertyCard({ p, layout = "grid", onHover }: { p: CardDTO; layout?: "grid" | "list"; onHover?: (id: string | null) => void }) {
  const { isFav, toggleFav, compare, toggleCompare } = useClientState();
  const fav = isFav("property", p.id);
  const inCompare = compare.includes(p.id);
  return (
    <article onMouseEnter={() => onHover?.(p.id)} onMouseLeave={() => onHover?.(null)} className={cn("group card overflow-hidden transition hover:shadow-lift", layout === "list" && "flex flex-col sm:flex-row")}>
      <Link href={`/dubai/property/${p.id}`} className={cn("relative block", layout === "list" ? "sm:w-[300px] sm:shrink-0" : "")}>
        <SmartImage src={p.image} alt={p.title} className={cn("aspect-[4/3] transition duration-500 group-hover:scale-[1.02]", layout === "list" && "sm:aspect-auto sm:h-full")} w={800} />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm">{p.tx === "sale" ? "For sale" : "For rent"}</span>
          {p.completion === "off-plan" ? <span className="rounded-full bg-gold px-2.5 py-1 text-[11px] font-semibold text-white">Off-plan{p.handover ? ` · ${p.handover}` : ""}</span> : null}
          {p.isDemo ? <DemoTag className="bg-white/95" /> : null}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-display text-[19px] font-semibold tracking-tight">{fmtAED(p.price)}{p.tx === "rent" ? <span className="text-[13px] font-normal text-ink-400"> /year</span> : null}</div>
            <div className="text-[12px] text-ink-400">
              AED {fmtNum(p.psf)}/sq ft{p.tx === "rent" ? ` · ≈ ${fmtAED(p.price / 12)}/mo` : ""}
              {p.priceDrop ? <span className="ml-2 inline-flex items-center gap-0.5 font-medium text-emerald-700"><TrendingDown className="h-3 w-3" />Reduced</span> : null}
            </div>
          </div>
          <div className="flex gap-1">
            <button onClick={() => toggleCompare(p.id)} aria-pressed={inCompare} aria-label="Add to compare" title="Compare" className={cn("grid h-9 w-9 place-items-center rounded-full border transition", inCompare ? "border-navy bg-navy text-white" : "border-line text-ink-400 hover:text-ink")}><GitCompare className="h-4 w-4" /></button>
            <button onClick={() => toggleFav("property", p.id)} aria-pressed={fav} aria-label="Save property" title="Save" className={cn("grid h-9 w-9 place-items-center rounded-full border transition", fav ? "border-rose-200 bg-rose-50 text-rose-600" : "border-line text-ink-400 hover:text-ink")}><Heart className={cn("h-4 w-4", fav && "fill-current")} /></button>
          </div>
        </div>
        <Link href={`/dubai/property/${p.id}`} className="mt-2 line-clamp-1 text-[14px] font-medium text-ink-700 hover:text-navy">{p.title}</Link>
        <div className="mt-0.5 line-clamp-1 text-[12.5px] text-ink-400">{p.building ? <>{p.building} · </> : null}{p.community}</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-3 text-[12.5px] text-ink-500">
          {p.type !== "commercial" ? <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{bedsLabel(p.beds)}</span> : <span>Office</span>}
          <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{p.baths}</span>
          <span className="inline-flex items-center gap-1"><Ruler className="h-3.5 w-3.5" />{fmtNum(p.size)} sq ft</span>
          <span className="ml-auto text-[11px] text-ink-300">{p.id}</span>
        </div>
      </div>
    </article>
  );
}
