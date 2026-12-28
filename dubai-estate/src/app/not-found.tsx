import Link from "next/link";
export default function NotFound() {
  return <div className="container py-24 text-center"><div className="eyebrow">404</div><h1 className="h-display mt-2 text-[34px]">We couldn&apos;t find that page</h1><p className="mt-2 text-ink-500">The listing may have been archived or the link is incorrect.</p><div className="mt-6 flex justify-center gap-2"><Link href="/" className="chip">Home</Link><Link href="/map" className="chip chip-active">Explore the map</Link></div></div>;
}
