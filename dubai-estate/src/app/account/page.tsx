import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/server/auth";
import { db } from "@/lib/server/store";
import { alertsFor } from "@/lib/server/alerts";
import { ROLE_LABEL, can } from "@/lib/rbac";
import { AlertsList, LogoutButton } from "@/components/misc/AccountClient";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const s = await getSession();
  if (!s) redirect("/login?next=/account");
  const st = db();
  const searches = st.savedSearches.filter((x) => x.userId === s.uid).map((x) => ({ ...x, alerts: alertsFor(x) }));
  const enquiries = st.enquiries.filter((e) => e.userId === s.uid);
  return (
    <div className="container py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h-display text-[34px]">Hello, {s.name.split(" ")[0]}</h1><p className="text-ink-500">{s.email} · {ROLE_LABEL[s.role]}</p></div>
        <div className="flex gap-2">{can(s.role, "admin.access") ? <Link href="/admin" className="chip">Admin dashboard</Link> : null}<Link href="/saved" className="chip">Saved properties</Link><LogoutButton /></div>
      </div>
      <section className="mt-10">
        <h2 className="font-display text-[22px] font-semibold">Saved searches & price alerts</h2>
        <p className="text-[13.5px] text-ink-500">Alerts show new matching listings and price reductions since you last checked. Email delivery activates when an email provider is configured.</p>
        <AlertsList items={searches} />
      </section>
      <section className="mt-10">
        <h2 className="font-display text-[22px] font-semibold">My enquiries</h2>
        {enquiries.length ? <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">{enquiries.map((e) => <li key={e.id} className="flex items-center justify-between px-4 py-3 text-[14px]"><span>{e.type} · {e.propertyId ? <Link className="link" href={`/dubai/property/${e.propertyId}`}>{e.propertyId}</Link> : e.buildingId}</span><span className="text-[12px] text-ink-400">{fmtDate(e.createdAt)} · {e.status}</span></li>)}</ul> : <p className="mt-2 text-ink-400">No enquiries yet.</p>}
      </section>
    </div>
  );
}
