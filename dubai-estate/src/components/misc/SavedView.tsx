"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useClientState } from "../layout/ClientState";
import { PropertyCard } from "../PropertyCard";
import { SmartImage } from "../ui/SmartImage";
import type { CardDTO } from "@/lib/dto";

export function SavedView() {
  const { favourites, loggedIn } = useClientState();
  const [data, setData] = useState<{ properties: CardDTO[]; buildings: { id: string; slug: string; name: string; image: string; community?: string }[] } | null>(null);
  const pids = favourites.filter((f) => f.kind === "property").map((f) => f.id).join(",");
  const bids = favourites.filter((f) => f.kind === "building").map((f) => f.id).join(",");
  useEffect(() => { fetch(`/api/cards?ids=${encodeURIComponent(pids)}&buildings=${encodeURIComponent(bids)}`).then((r) => r.json()).then(setData); }, [pids, bids]);
  if (!data) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-mist" />;
  return (
    <div className="mt-8 space-y-10">
      {!loggedIn ? <p className="rounded-xl bg-mist p-3 text-[13px] text-ink-500"><Link href="/login?next=/saved" className="link">Log in</Link> to sync favourites across devices and receive price alerts.</p> : null}
      <section>
        <h2 className="font-display text-[20px] font-semibold">Properties ({data.properties.length})</h2>
        {data.properties.length ? <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data.properties.map((p) => <PropertyCard key={p.id} p={p} />)}</div> : <p className="mt-2 text-ink-400">No saved properties yet — tap the heart on any listing.</p>}
      </section>
      <section>
        <h2 className="font-display text-[20px] font-semibold">Buildings ({data.buildings.length})</h2>
        {data.buildings.length ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{data.buildings.map((b) => <Link key={b.id} href={`/dubai/buildings/${b.slug}`} className="card flex items-center gap-3 p-3 hover:shadow-lift"><SmartImage src={b.image} alt={b.name} className="h-14 w-16 rounded-lg" w={200} /><div><div className="font-semibold">{b.name}</div><div className="text-[12px] text-ink-400">{b.community}</div></div></Link>)}</div> : <p className="mt-2 text-ink-400">No saved buildings yet.</p>}
      </section>
    </div>
  );
}
