"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin, Building2, Landmark, Briefcase, Hash, Sparkles, Clock } from "lucide-react";
import { useClientState } from "../layout/ClientState";
import { cn } from "@/lib/format";

type Sug = { kind: "area" | "building" | "project" | "developer" | "property"; label: string; sub: string; href: string };
const ICON = { area: MapPin, building: Building2, project: Landmark, developer: Briefcase, property: Hash };
const SUGGESTED = ["2 bed in Dubai South under AED 1.3M with good rental potential", "Furnished studio for rent in JVC under 60k", "Villa in Dubai Hills Estate", "Off-plan in Business Bay"];

export function HeroSearch() {
  const router = useRouter();
  const { recent, pushRecent } = useClientState();
  const [tx, setTx] = useState<"sale" | "rent">("sale");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [ai, setAi] = useState(false);
  const [sugs, setSugs] = useState<Sug[]>([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ai || q.trim().length < 2) { setSugs([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctl.signal }).then((r) => r.json()).then((d) => { setSugs(d.items ?? []); setHi(-1); }).catch(() => {});
    }, 140);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, ai]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function submit(text = q) {
    const t = text.trim();
    if (t) pushRecent(t);
    if (ai && t) { router.push(`/search?nl=${encodeURIComponent(t)}`); return; }
    const p = new URLSearchParams();
    if (t) p.set("q", t);
    if (type) p.set("types", type);
    router.push(`${tx === "sale" ? "/buy" : "/rent"}${p.toString() ? `?${p}` : ""}`);
  }

  const showRecent = open && !q && recent.length > 0 && !ai;
  return (
    <div ref={box} className="relative w-full max-w-3xl">
      <div className="rounded-2xl border border-line bg-white p-2 shadow-lift">
        <div className="flex flex-wrap items-center gap-1 px-1 pb-2 pt-1">
          {(["sale", "rent"] as const).map((t) => <button key={t} onClick={() => setTx(t)} className={cn("rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition", tx === t && !ai ? "bg-navy text-white" : "text-ink-500 hover:bg-mist")} aria-pressed={tx === t}>{t === "sale" ? "Buy" : "Rent"}</button>)}
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Property type" className="ml-1 h-8 rounded-lg border-none bg-mist px-2 text-[13px] text-ink-700 outline-none">
            <option value="">All types</option><option value="apartment">Apartment</option><option value="villa">Villa</option><option value="townhouse">Townhouse</option><option value="penthouse">Penthouse</option><option value="commercial">Commercial</option>
          </select>
          <button onClick={() => setAi((a) => !a)} aria-pressed={ai} className={cn("ml-auto inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition", ai ? "bg-gold-50 text-gold-600 ring-1 ring-gold-100" : "text-ink-400 hover:bg-mist")}><Sparkles className="h-3.5 w-3.5" /> AI search</button>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (hi >= 0 && sugs[hi]) { pushRecent(sugs[hi].label); router.push(sugs[hi].href); } else submit(); }} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-300" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, sugs.length - 1)); }
                if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, -1)); }
                if (e.key === "Escape") setOpen(false);
              }}
              placeholder={ai ? "Describe what you want, e.g. “2-bed in Dubai South under AED 1.3M with good rental potential”" : "Area, community, building, project, developer or property ID"}
              className="h-12 w-full rounded-xl bg-mist pl-11 pr-3 text-[15px] outline-none placeholder:text-ink-300 focus:bg-white focus:ring-4 focus:ring-navy-50"
              aria-label="Search" role="combobox" aria-expanded={open && sugs.length > 0} aria-controls="search-suggestions" autoComplete="off"
            />
          </div>
          <button type="submit" className="h-12 rounded-xl bg-navy px-6 text-[14px] font-semibold text-white hover:bg-navy-600">Search</button>
        </form>
      </div>
      {open && (sugs.length > 0 || showRecent || (ai && !q)) ? (
        <div id="search-suggestions" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-white py-2 shadow-lift">
          {sugs.map((s, i) => {
            const I = ICON[s.kind];
            return (
              <button key={s.href} role="option" aria-selected={i === hi} onMouseEnter={() => setHi(i)} onClick={() => { pushRecent(s.label); router.push(s.href); }} className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left", i === hi ? "bg-mist" : "")}>
                <I className="h-4 w-4 shrink-0 text-ink-300" /><span className="text-[14px] font-medium">{s.label}</span><span className="ml-auto text-[12px] text-ink-400">{s.sub}</span>
              </button>
            );
          })}
          {showRecent ? (<><div className="px-4 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-300">Recent searches</div>{recent.map((r) => <button key={r} onClick={() => { setQ(r); submit(r); }} className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] hover:bg-mist"><Clock className="h-4 w-4 text-ink-300" />{r}</button>)}</>) : null}
          {ai && !q ? (<><div className="px-4 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-ink-300">Try asking</div>{SUGGESTED.map((r) => <button key={r} onClick={() => { setQ(r); submit(r); }} className="flex w-full items-center gap-3 px-4 py-2 text-left text-[14px] hover:bg-mist"><Sparkles className="h-4 w-4 text-gold" />{r}</button>)}</>) : null}
        </div>
      ) : null}
    </div>
  );
}
