import { cn } from "@/lib/format";
import type { ReactNode } from "react";

export function Stat({ label, value, sub, className, accent }: { label: string; value: ReactNode; sub?: ReactNode; className?: string; accent?: boolean }) {
  return (
    <div className={cn("rounded-2xl border border-line bg-white p-4", accent && "border-navy-100 bg-navy-50/40", className)}>
      <div className="text-[12px] font-medium text-ink-400">{label}</div>
      <div className="mt-1 font-display text-[22px] font-semibold tracking-tight text-ink">{value}</div>
      {sub ? <div className="mt-0.5 text-[12px] text-ink-400">{sub}</div> : null}
    </div>
  );
}
export function SectionHeader({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow ? <div className="eyebrow mb-2">{eyebrow}</div> : null}
        <h2 className="h-display text-[26px] md:text-[32px]">{title}</h2>
        {sub ? <p className="mt-2 max-w-2xl text-[15px] text-ink-500">{sub}</p> : null}
      </div>
      {action}
    </div>
  );
}
export function Empty({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-10 text-center">
      <div className="font-display text-lg font-semibold">{title}</div>
      {sub ? <p className="mt-1 text-sm text-ink-400">{sub}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}
