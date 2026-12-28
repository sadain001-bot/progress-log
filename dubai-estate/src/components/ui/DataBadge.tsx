import { cn } from "@/lib/format";
import type { Verification } from "@/lib/types";
import { ShieldCheck, Activity, Calculator, FlaskConical, CircleSlash } from "lucide-react";

const META: Record<Verification, { label: string; cls: string; title: string; Icon: typeof ShieldCheck }> = {
  verified: { label: "Verified", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", title: "Confirmed against an official or licensed source", Icon: ShieldCheck },
  indicative: { label: "Indicative", cls: "bg-navy-50 text-navy-500 border-navy-100", title: "Derived from live asking prices or public information — not transaction values", Icon: Activity },
  estimated: { label: "Estimated", cls: "bg-amber-50 text-amber-700 border-amber-200", title: "Calculated or modelled by the platform", Icon: Calculator },
  demo: { label: "DEMO", cls: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200", title: "Fictional sample data for demonstration only — not real", Icon: FlaskConical },
  unavailable: { label: "Unavailable", cls: "bg-gray-50 text-gray-500 border-gray-200", title: "No reliable data held", Icon: CircleSlash },
};

export function DataBadge({ v, className, label }: { v: Verification; className?: string; label?: string }) {
  const m = META[v];
  return (
    <span title={m.title} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide", m.cls, className)}>
      <m.Icon className="h-3 w-3" aria-hidden /> {label ?? m.label}
    </span>
  );
}
export function DemoTag({ className }: { className?: string }) { return <DataBadge v="demo" className={className} />; }

/** Provenance line shown beneath every statistic block. */
export function SourceNote({ source, period, v, className }: { source: string; period: string; v: Verification; className?: string }) {
  return (
    <p className={cn("mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-400", className)}>
      <DataBadge v={v} /> <span>Source: {source}</span> <span aria-hidden>·</span> <span>Period: {period}</span>
    </p>
  );
}
