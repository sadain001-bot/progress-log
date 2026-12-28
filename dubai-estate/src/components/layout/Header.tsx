"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, Map as MapIcon, Heart, User, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/format";

const NAV = [
  { href: "/", label: "Home" }, { href: "/buy", label: "Buy" }, { href: "/rent", label: "Rent" }, { href: "/sell", label: "Sell" },
  { href: "/dubai/areas", label: "Areas" }, { href: "/dubai/buildings", label: "Buildings" }, { href: "/dubai/projects", label: "Projects" },
  { href: "/dubai/developers", label: "Developers" }, { href: "/insights", label: "Market Insights" }, { href: "/about", label: "About Us" },
];

export function Header({ session }: { session: { name: string; role: string; isStaff: boolean } | null }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/85 backdrop-blur-xl">
      <div className="container flex h-16 items-center gap-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Manzil Intelligence home">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-navy text-[13px] font-bold text-gold-100">M</span>
          <span className="font-display text-[16px] font-semibold tracking-tight">Manzil<span className="text-gold-600">.</span><span className="ml-1 hidden text-ink-400 sm:inline">Intelligence</span></span>
        </Link>
        <nav className="ml-4 hidden flex-1 items-center gap-0.5 xl:flex" aria-label="Main">
          {NAV.map((n) => <Link key={n.href} href={n.href} className={cn("rounded-lg px-2.5 py-2 text-[13.5px] font-medium transition", active(n.href) ? "text-navy" : "text-ink-500 hover:text-ink")}>{n.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/map" className="hidden h-9 items-center gap-1.5 rounded-xl bg-navy px-3.5 text-[13px] font-medium text-white hover:bg-navy-600 sm:inline-flex"><MapIcon className="h-4 w-4" /> Explore map</Link>
          <Link href="/saved" className="grid h-9 w-9 place-items-center rounded-xl text-ink-500 hover:bg-mist" aria-label="Saved"><Heart className="h-[18px] w-[18px]" /></Link>
          {session ? (
            <>
              {session.isStaff ? <Link href="/admin" className="grid h-9 w-9 place-items-center rounded-xl text-ink-500 hover:bg-mist" aria-label="Admin dashboard"><LayoutDashboard className="h-[18px] w-[18px]" /></Link> : null}
              <Link href="/account" className="hidden h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-[13px] font-medium md:inline-flex"><User className="h-4 w-4" />{session.name.split(" ")[0]}</Link>
            </>
          ) : (
            <Link href="/login" className="hidden h-9 items-center rounded-xl border border-line px-3.5 text-[13px] font-medium hover:border-ink-300 md:inline-flex">Login / Register</Link>
          )}
          <button className="grid h-9 w-9 place-items-center rounded-xl hover:bg-mist xl:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      {open ? (
        <div className="border-t border-line bg-white xl:hidden">
          <nav className="container grid grid-cols-2 gap-1 py-3" aria-label="Mobile">
            {[...NAV, { href: "/map", label: "Explore map" }, { href: "/calculator", label: "Investment calculator" }, { href: "/compare", label: "Compare" }, { href: "/assistant", label: "AI assistant" }, session ? { href: "/account", label: "My account" } : { href: "/login", label: "Login / Register" }].map((n) => (
              <Link key={n.href + n.label} href={n.href} className={cn("rounded-lg px-3 py-2.5 text-[14px] font-medium", active(n.href) ? "bg-navy-50 text-navy" : "text-ink-700 hover:bg-mist")}>{n.label}</Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
