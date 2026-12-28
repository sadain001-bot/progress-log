"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, Trash2, CheckCheck } from "lucide-react";
import { PropertyCard } from "../PropertyCard";
import type { CardDTO } from "@/lib/dto";

type Item = { id: string; name: string; query: Record<string, string>; alerts: { total: number; newCount: number; dropCount: number; newMatches: CardDTO[]; priceDrops: CardDTO[] } };

export function AlertsList({ items }: { items: Item[] }) {
  const router = useRouter();
  const act = async (id: string, action: "delete" | "mark-read") => { await fetch("/api/saved-searches", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action }) }); router.refresh(); };
  if (!items.length) return <p className="mt-3 text-ink-400">No saved searches. Use “Save search & alerts” on the <Link href="/buy" className="link">Buy</Link> or <Link href="/rent" className="link">Rent</Link> pages.</p>;
  return (
    <div className="mt-4 space-y-5">
      {items.map((s) => (
        <div key={s.id} className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><div className="flex items-center gap-2 font-semibold"><Bell className="h-4 w-4 text-gold-600" />{s.name}</div><div className="text-[12.5px] text-ink-400">{s.alerts.total} matches · <span className="font-semibold text-navy">{s.alerts.newCount} new</span> · <span className="font-semibold text-emerald-700">{s.alerts.dropCount} price drops</span></div></div>
            <div className="flex gap-2"><Link href={`${s.query.transaction === "rent" ? "/rent" : "/buy"}?${new URLSearchParams(s.query)}`} className="chip">Open search</Link><button onClick={() => act(s.id, "mark-read")} className="chip"><CheckCheck className="h-3.5 w-3.5" />Mark seen</button><button onClick={() => act(s.id, "delete")} className="chip text-red-600"><Trash2 className="h-3.5 w-3.5" />Delete</button></div>
          </div>
          {s.alerts.newMatches.length || s.alerts.priceDrops.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[...s.alerts.priceDrops, ...s.alerts.newMatches].filter((v, i, a) => a.findIndex((x) => x.id === v.id) === i).slice(0, 4).map((p) => <PropertyCard key={p.id} p={p} />)}</div> : null}
        </div>
      ))}
    </div>
  );
}

export function LogoutButton() {
  return <button className="chip" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); window.location.href = "/"; }}>Log out</button>;
}
