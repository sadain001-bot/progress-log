import type { Metadata } from "next";
export const metadata: Metadata = { title: "Disclaimer", alternates: { canonical: "/legal/disclaimer" } };
export default function Disclaimer() {
  return (
    <div className="container max-w-3xl py-14 text-[15px] leading-relaxed text-ink-700">
      <h1 className="h-display text-[34px]">Disclaimer</h1>
      <p className="mt-4">Information on this platform is provided for general information only. Asking prices are set by advertisers and are not guaranteed or registered transaction values. Estimated rents, yields, ownership costs and calculator outputs are illustrative and depend on assumptions that may not hold.</p>
      <p className="mt-3">Nothing on this platform constitutes investment, financial, legal or tax advice. Before transacting, verify property details with the Dubai Land Department, obtain advice from a RERA-licensed broker and independent professionals, and confirm all fees with the relevant authorities and lenders.</p>
      <p className="mt-3">Listings must carry a valid DLD advertising permit (Trakheesi) where required. Developer names are used for identification only; no partnership or endorsement is implied unless expressly stated.</p>
      <p className="mt-3"><strong>Demo build:</strong> buildings, listings, agents, agencies, permit numbers, prices and historical series are fictional.</p>
    </div>
  );
}
