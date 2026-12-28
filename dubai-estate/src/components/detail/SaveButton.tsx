"use client";
import { Heart, Share2, GitCompare } from "lucide-react";
import { useClientState } from "../layout/ClientState";
import { cn } from "@/lib/format";

export function SaveButton({ kind, id }: { kind: "property" | "building"; id: string }) {
  const { isFav, toggleFav } = useClientState();
  const on = isFav(kind, id);
  return <button onClick={() => toggleFav(kind, id)} aria-pressed={on} className={cn("inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-[13.5px] font-medium transition", on ? "border-rose-200 bg-rose-50 text-rose-600" : "border-line bg-white hover:border-ink-300")}><Heart className={cn("h-4 w-4", on && "fill-current")} />{on ? "Saved" : "Save"}</button>;
}

export function ShareButton({ title }: { title: string }) {
  const { toast } = useClientState();
  return (
    <button
      onClick={async () => {
        const url = window.location.href;
        try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast("Link copied"); } } catch { /* cancelled */ }
      }}
      className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-[13.5px] font-medium hover:border-ink-300"
    ><Share2 className="h-4 w-4" />Share</button>
  );
}

export function CompareToggle({ id }: { id: string }) {
  const { compare, toggleCompare } = useClientState();
  const on = compare.includes(id);
  return <button onClick={() => toggleCompare(id)} aria-pressed={on} className={cn("inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-[13.5px] font-medium", on ? "border-navy bg-navy text-white" : "border-line bg-white hover:border-ink-300")}><GitCompare className="h-4 w-4" />{on ? "In comparison" : "Compare"}</button>;
}
