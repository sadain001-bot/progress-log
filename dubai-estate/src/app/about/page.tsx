import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "About Us", alternates: { canonical: "/about" } };
export default function About() {
  return (
    <div className="container max-w-3xl py-14">
      <div className="eyebrow">About</div>
      <h1 className="h-display mt-2 text-[38px]">Real estate decisions deserve better data.</h1>
      <div className="mt-6 space-y-4 text-[16px] leading-relaxed text-ink-700">
        <p>Manzil Intelligence combines property search with location and market intelligence, so a tenant looking for a one-bedroom and an investor deploying AED 2 million can both understand what they are looking at — the community, the building, the price, the rent and the risks.</p>
        <p>Our principles: every figure carries its <strong>source, period and reliability label</strong> (verified, indicative, estimated, demo or unavailable). Asking prices are never presented as transaction prices. Listings are published only after review, with regulatory permit checks built into the workflow.</p>
        <p>This build is a demonstration platform populated with clearly labelled demo data. See <Link href="/data-sources" className="link">Data sources & methodology</Link> for what is real, what is estimated and what requires official data access.</p>
      </div>
    </div>
  );
}
