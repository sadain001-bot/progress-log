"use client";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/format";

export function Tabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [a, setA] = useState(tabs[0]?.id);
  return (
    <div>
      <div className="flex gap-1 overflow-x-auto border-b border-line" role="tablist">
        {tabs.map((t) => <button key={t.id} role="tab" aria-selected={a === t.id} onClick={() => setA(t.id)} className={cn("-mb-px whitespace-nowrap border-b-2 px-3.5 py-2.5 text-[13.5px] font-medium", a === t.id ? "border-navy text-navy" : "border-transparent text-ink-400 hover:text-ink")}>{t.label}</button>)}
      </div>
      <div className="pt-5">{tabs.find((t) => t.id === a)?.content}</div>
    </div>
  );
}
