import Link from "next/link";

export function Footer() {
  const cols = [
    { h: "Explore", l: [["Buy", "/buy"], ["Rent", "/rent"], ["Sell", "/sell"], ["Interactive map", "/map"], ["Areas", "/dubai/areas"], ["Buildings", "/dubai/buildings"]] },
    { h: "Intelligence", l: [["Market insights", "/insights"], ["Investment calculator", "/calculator"], ["Compare properties", "/compare"], ["AI area assistant", "/assistant"], ["Developers", "/dubai/developers"], ["Projects", "/dubai/projects"]] },
    { h: "Company", l: [["About us", "/about"], ["Data sources & methodology", "/data-sources"], ["Disclaimer", "/legal/disclaimer"], ["Login", "/login"]] },
  ];
  return (
    <footer className="mt-24 border-t border-line bg-mist/60">
      <div className="container grid gap-10 py-14 md:grid-cols-4">
        <div>
          <div className="font-display text-[17px] font-semibold">Manzil<span className="text-gold-600">.</span> Intelligence</div>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-500">Dubai real estate discovery and intelligence. Explore communities, buildings, prices and yields — with every figure labelled by source and reliability.</p>
        </div>
        {cols.map((c) => (
          <div key={c.h}>
            <div className="text-[12px] font-semibold uppercase tracking-wider text-ink-400">{c.h}</div>
            <ul className="mt-3 space-y-2">{c.l.map(([t, h]) => <li key={h}><Link href={h} className="text-[13.5px] text-ink-700 hover:text-navy">{t}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container space-y-2 py-6 text-[11.5px] leading-relaxed text-ink-400">
          <p><strong className="text-ink-500">Demo build:</strong> buildings, listings, agents, prices and historical trends on this site are FICTIONAL demo data unless explicitly labelled otherwise. Asking prices are not transaction values. Nothing on this platform is investment, legal or financial advice. Developer names are listed for directory purposes only — no partnership or endorsement is implied.</p>
          <p>Map data © <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. Illustrative photography via Unsplash. © {new Date().getFullYear()} Manzil Intelligence (demo).</p>
        </div>
      </div>
    </footer>
  );
}
