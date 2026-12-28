"use client";
import { useEffect, useState } from "react";
import { GraduationCap, Hospital, Stethoscope, ShoppingBag, ShoppingCart, Utensils, TrainFront, Bus, Plane, Trees, Waves, MapPin } from "lucide-react";
import { DataBadge } from "./ui/DataBadge";

type Item = { id: string; name: string; category: string; distanceKm: number; source: string };
const ICONS: Record<string, typeof MapPin> = { school: GraduationCap, hospital: Hospital, clinic: Stethoscope, mall: ShoppingBag, supermarket: ShoppingCart, restaurant: Utensils, metro: TrainFront, bus: Bus, airport: Plane, park: Trees, beach: Waves, landmark: MapPin };
const LABEL: Record<string, string> = { school: "School", hospital: "Hospital", clinic: "Clinic", mall: "Mall", supermarket: "Supermarket", restaurant: "Restaurant / café", metro: "Metro / rail", bus: "Bus stop", airport: "Airport", park: "Park", beach: "Beach", landmark: "Landmark" };

export function NearbyList({ center, limit = 12, radius = 2500, grouped = false }: { center: [number, number]; limit?: number; radius?: number; grouped?: boolean }) {
  const [data, setData] = useState<{ items: Item[]; source: string; note: string } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    setData(null);
    fetch(`/api/pois?lat=${center[1]}&lng=${center[0]}&r=${radius}`).then((r) => r.json()).then(setData).catch(() => setErr(true));
  }, [center[0], center[1], radius]); // eslint-disable-line react-hooks/exhaustive-deps
  if (err) return <p className="text-[13px] text-ink-400">Nearby facilities unavailable.</p>;
  if (!data) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse rounded-lg bg-mist" />)}</div>;
  const items = data.items.slice(0, grouped ? 60 : limit);
  const groups: [string, Item[]][] = grouped ? Object.entries(items.reduce<Record<string, Item[]>>((a, i) => ((a[i.category] ??= []).push(i), a), {})) : [["all", items]];
  return (
    <div>
      <div className={grouped ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : ""}>
        {groups.map(([cat, list]) => (
          <div key={cat}>
            {grouped ? <div className="mb-1.5 text-[12px] font-semibold text-ink-500">{LABEL[cat] ?? cat}</div> : null}
            <ul className="divide-y divide-line rounded-xl border border-line">
              {list.slice(0, grouped ? 4 : limit).map((i) => {
                const I = ICONS[i.category] ?? MapPin;
                return (
                  <li key={i.id} className="flex items-center gap-2.5 px-3 py-2 text-[13px]">
                    <I className="h-4 w-4 shrink-0 text-navy-500" />
                    <span className="min-w-0 flex-1 truncate">{i.name}</span>
                    {!grouped ? <span className="text-[11px] text-ink-400">{LABEL[i.category]}</span> : null}
                    <span className="w-14 text-right text-[12px] font-medium text-ink-500">{i.distanceKm < 1 ? `${Math.round(i.distanceKm * 1000)} m` : `${i.distanceKm.toFixed(1)} km`}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-400"><DataBadge v={data.source === "osm" ? "indicative" : "estimated"} label={data.source === "osm" ? "OpenStreetMap" : "Curated fallback"} /> {data.note}</p>
    </div>
  );
}
