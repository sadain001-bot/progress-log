import Link from "next/link";
import { Stat } from "@/components/ui/Card";
import { BarsChart } from "@/components/charts/Charts";
import { db } from "@/lib/server/store";
import { fmtDate } from "@/lib/format";

export default function AdminHome() {
  const s = db();
  const by = (st: string) => s.properties.filter((p) => p.status === st).length;
  const views = s.properties.reduce((a, p) => a + p.views + (s.pageViews[p.id] ?? 0), 0);
  const topViewed = s.properties.map((p) => ({ id: p.id, v: p.views + (s.pageViews[p.id] ?? 0) })).sort((a, b) => b.v - a.v).slice(0, 6);
  const byCommunity = s.communities.map((c) => ({ name: c.name.replace("Jumeirah Village Circle", "JVC"), listings: s.properties.filter((p) => p.communityId === c.id && p.status === "published").length })).sort((a, b) => b.listings - a.listings).slice(0, 10);
  const permitGaps = s.properties.filter((p) => p.status === "published" && !p.permitVerified && !p.isDemo).length;
  return (
    <div>
      <h1 className="h-display text-[30px]">Dashboard</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat accent label="Published listings" value={by("published")} sub={`${by("pending")} pending · ${by("archived")} archived`} />
        <Stat label="Approval queue" value={s.submissions.filter((x) => x.status === "pending").length} sub={<Link className="link" href="/admin/submissions">Review →</Link>} />
        <Stat label="New enquiries" value={s.enquiries.filter((e) => e.status === "new").length} sub={`${s.enquiries.length} total`} />
        <Stat label="Listing views (all time)" value={views.toLocaleString()} sub={`${s.users.length} users · ${s.agents.filter((a) => a.active).length} active agents`} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Control: live non-demo listings without verified permit" value={permitGaps} sub={permitGaps ? "Exception — investigate" : "No exceptions"} />
        <Stat label="Imports run" value={s.importLogs.length} sub={s.importLogs[0] ? `Last: ${fmtDate(s.importLogs[0].at)}` : "—"} />
        <Stat label="Audit events" value={s.auditLogs.length} sub={<Link className="link" href="/admin/audit">View log →</Link>} />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <div className="card p-5"><div className="mb-2 font-semibold">Published listings by community</div><BarsChart data={byCommunity} x="name" series={[{ key: "listings", label: "Listings" }]} horizontal height={320} /></div>
        <div className="card p-5">
          <div className="mb-2 font-semibold">Most viewed listings</div>
          <ul className="divide-y divide-line">{topViewed.map((t) => <li key={t.id} className="flex justify-between py-2 text-[13.5px]"><Link className="link" href={`/dubai/property/${t.id}`}>{t.id}</Link><span>{t.v.toLocaleString()} views</span></li>)}</ul>
          <div className="mt-4 font-semibold">Recent activity</div>
          <ul className="mt-1 divide-y divide-line text-[12.5px]">{s.auditLogs.slice(0, 6).map((a) => <li key={a.id} className="flex justify-between py-1.5"><span>{a.action} · {a.entityId}</span><span className="text-ink-400">{a.actorEmail}</span></li>)}{!s.auditLogs.length ? <li className="py-2 text-ink-400">No activity yet.</li> : null}</ul>
        </div>
      </div>
    </div>
  );
}
