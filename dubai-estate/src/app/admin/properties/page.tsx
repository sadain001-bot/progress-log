import Link from "next/link";
import { ActionButton } from "@/components/admin/AdminClient";
import { DataBadge } from "@/components/ui/DataBadge";
import { db } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { can } from "@/lib/rbac";
import { fmtAED, fmtDate, cn } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminProperties({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const s = (await getSession())!;
  const st = db();
  const me = st.users.find((u) => u.id === s.uid);
  const manage = can(s.role, "properties.manage");
  const isAdmin = s.role === "admin" || s.role === "super_admin";
  const q = (sp.q ?? "").toLowerCase();
  const list = st.properties.filter((p) => (manage || p.agentId === me?.agentId) && (!sp.status || p.status === sp.status) && (!q || p.id.toLowerCase().includes(q) || p.title.toLowerCase().includes(q)));
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = list.slice((page - 1) * 25, page * 25);
  const qs = (o: Record<string, string | undefined>) => new URLSearchParams(Object.entries({ status: sp.status, q: sp.q, ...o }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h-display text-[28px]">Listings</h1><p className="text-[13px] text-ink-400">{list.length} {manage ? "listings" : "of your listings"}</p></div>
        <Link href="/admin/properties/new" className="rounded-xl bg-navy px-4 py-2.5 text-[13.5px] font-semibold text-white">+ Add property</Link>
      </div>
      <form className="mt-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search ID or title" className="input h-9 max-w-xs" />
        {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
        <button className="chip">Search</button>
        {["", "published", "pending", "draft", "archived", "rejected"].map((x) => <Link key={x} href={`/admin/properties?${qs({ status: x || undefined, page: undefined })}`} className={cn("chip", (sp.status ?? "") === x && "chip-active")}>{x || "All"}</Link>)}
      </form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[900px] text-[13px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-2.5 font-medium">ID</th><th className="font-medium">Title</th><th className="font-medium">Price</th><th className="font-medium">Status</th><th className="font-medium">Permit</th><th className="font-medium">Updated</th><th className="font-medium">Actions</th></tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className="border-t border-line align-top">
              <td className="p-2.5 font-mono text-[12px]">{p.status === "published" ? <Link className="link" href={`/dubai/property/${p.id}`}>{p.id}</Link> : p.id}</td>
              <td className="max-w-[260px] p-2.5"><div className="line-clamp-2">{p.title}</div>{p.isDemo ? <DataBadge v="demo" /> : null}</td>
              <td className="whitespace-nowrap p-2.5">{fmtAED(p.price)}</td>
              <td className="p-2.5"><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", p.status === "published" ? "bg-emerald-50 text-emerald-700" : p.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-mist text-ink-500")}>{p.status}</span></td>
              <td className="p-2.5 text-[12px]">{p.permitNumber ?? <span className="text-red-600">missing</span>}{p.permitVerified ? " ✓" : ""}</td>
              <td className="p-2.5 text-[12px] text-ink-400">{fmtDate(p.updatedAt)}</td>
              <td className="p-2.5"><div className="flex flex-wrap gap-1">
                <Link href={`/admin/properties/${p.id}`} className="rounded-lg border border-line px-2.5 py-1.5 text-[12px] font-semibold hover:bg-mist">Edit</Link>
                <ActionButton url="/api/admin/properties" body={{ id: p.id, action: "price" }} prompt={`New price for ${p.id} (AED)`} promptKey="price" label="Price" />
                {manage && p.status !== "published" ? <ActionButton url="/api/admin/properties" body={{ id: p.id, action: "status", status: "published" }} label="Publish" variant="primary" /> : null}
                {p.status !== "archived" ? <ActionButton url="/api/admin/properties" body={{ id: p.id, action: "status", status: "archived" }} label="Archive" /> : null}
                {manage && p.status === "pending" ? <ActionButton url="/api/admin/properties" body={{ id: p.id, action: "status", status: "rejected" }} label="Reject" variant="danger" /> : null}
                {isAdmin ? <ActionButton url={`/api/admin/properties?id=${encodeURIComponent(p.id)}`} method="DELETE" label="Delete" variant="danger" confirm={`Permanently delete ${p.id}? Prefer Archive to keep an audit trail.`} /> : null}
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center gap-2 text-[13px]">
        {page > 1 ? <Link className="chip" href={`/admin/properties?${qs({ page: String(page - 1) })}`}>← Prev</Link> : null}
        <span>Page {page} of {Math.max(1, Math.ceil(list.length / 25))}</span>
        {page * 25 < list.length ? <Link className="chip" href={`/admin/properties?${qs({ page: String(page + 1) })}`}>Next →</Link> : null}
      </div>
    </div>
  );
}
