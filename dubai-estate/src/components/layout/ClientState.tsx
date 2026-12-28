"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type FavKind = "property" | "building";
interface Fav { kind: FavKind; id: string }
interface Ctx {
  favourites: Fav[];
  isFav: (kind: FavKind, id: string) => boolean;
  toggleFav: (kind: FavKind, id: string) => void;
  compare: string[];
  toggleCompare: (id: string) => void;
  clearCompare: () => void;
  recent: string[];
  pushRecent: (q: string) => void;
  loggedIn: boolean;
  toast: (msg: string) => void;
}

const C = createContext<Ctx | null>(null);
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };

export function ClientStateProvider({ children, loggedIn }: { children: ReactNode; loggedIn: boolean }) {
  const [favourites, setFavs] = useState<Fav[]>([]);
  const [compare, setCompare] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [toastMsg, setToast] = useState<string | null>(null);

  useEffect(() => {
    setFavs(read("de:favs", []));
    setCompare(read("de:compare", []));
    setRecent(read("de:recent", []));
    if (!loggedIn) return;
    fetch("/api/favourites").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d?.items) return;
      const server: Fav[] = d.items.map((f: { kind: FavKind; refId: string }) => ({ kind: f.kind, id: f.refId }));
      setFavs((local) => {
        const merged = [...server];
        for (const l of local) if (!merged.some((m) => m.kind === l.kind && m.id === l.id)) {
          merged.push(l);
          fetch("/api/favourites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: l.kind, refId: l.id, on: true }) });
        }
        write("de:favs", merged);
        return merged;
      });
    }).catch(() => {});
  }, [loggedIn]);

  const toast = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(null), 2600); }, []);

  const toggleFav = useCallback((kind: FavKind, id: string) => {
    setFavs((cur) => {
      const on = !cur.some((f) => f.kind === kind && f.id === id);
      const next = on ? [...cur, { kind, id }] : cur.filter((f) => !(f.kind === kind && f.id === id));
      write("de:favs", next);
      if (loggedIn) fetch("/api/favourites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, refId: id, on }) }).catch(() => {});
      toast(on ? "Saved to favourites" : "Removed from favourites");
      return next;
    });
  }, [loggedIn, toast]);

  const toggleCompare = useCallback((id: string) => {
    setCompare((cur) => {
      if (!cur.includes(id) && cur.length >= 4) { toast("You can compare up to 4 properties"); return cur; }
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      write("de:compare", next);
      return next;
    });
  }, [toast]);

  const value = useMemo<Ctx>(() => ({
    favourites, isFav: (k, id) => favourites.some((f) => f.kind === k && f.id === id), toggleFav,
    compare, toggleCompare, clearCompare: () => { setCompare([]); write("de:compare", []); },
    recent, pushRecent: (q: string) => setRecent((cur) => { const n = [q, ...cur.filter((x) => x !== q)].slice(0, 6); write("de:recent", n); return n; }),
    loggedIn, toast,
  }), [favourites, toggleFav, compare, toggleCompare, recent, loggedIn, toast]);

  return (
    <C.Provider value={value}>
      {children}
      {compare.length > 0 ? (
        <a href={`/compare?ids=${compare.join(",")}`} className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-[13px] font-medium text-white shadow-lift hover:bg-ink-700">
          Compare {compare.length} {compare.length === 1 ? "property" : "properties"} →
        </a>
      ) : null}
      {toastMsg ? <div role="status" className="fixed right-5 top-20 z-[60] animate-fade-up rounded-xl bg-ink px-4 py-2.5 text-[13px] text-white shadow-lift">{toastMsg}</div> : null}
    </C.Provider>
  );
}

export function useClientState() {
  const c = useContext(C);
  if (!c) throw new Error("ClientStateProvider missing");
  return c;
}
