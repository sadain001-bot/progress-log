import type { Metadata } from "next";
import { ShieldCheck, ClipboardCheck, Megaphone } from "lucide-react";
import { SellForm } from "@/components/forms/SellForm";
import { db } from "@/lib/server/store";

export const metadata: Metadata = { title: "Sell or Rent Out Your Dubai Property", description: "Submit your property for review. Every listing is checked by our team before publication.", alternates: { canonical: "/sell" } };
export const dynamic = "force-dynamic";

const STEPS = [
  { Icon: ClipboardCheck, t: "1. Submit", d: "Property details, price, size and photos." },
  { Icon: ShieldCheck, t: "2. Review & verification", d: "An administrator checks ownership documents (title deed / Form A) and obtains or validates the Trakheesi advertising permit." },
  { Icon: Megaphone, t: "3. Publish", d: "Approved listings go live and appear on the map, area and building pages." },
];

export default function SellPage() {
  const communities = db().communities.map((c) => ({ id: c.id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="container py-10">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <div className="eyebrow">List your property</div>
          <h1 className="h-display mt-2 text-[36px]">Sell or rent out your property</h1>
          <p className="mt-3 text-ink-500">Submit your details and photos. Our team reviews every submission before it is published — no listing goes live without approval and the applicable DLD advertising permit.</p>
          <ol className="mt-8 space-y-5">{STEPS.map(({ Icon, t, d }) => <li key={t} className="flex gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy"><Icon className="h-5 w-5" /></span><div><div className="font-semibold">{t}</div><div className="text-[14px] text-ink-500">{d}</div></div></li>)}</ol>
        </div>
        <div className="card p-6"><SellForm communities={communities} /></div>
      </div>
    </div>
  );
}
