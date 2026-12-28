import Link from "next/link";
import { ActionButton } from "@/components/admin/AdminClient";
import { db } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { can } from "@/lib/rbac";
import { fmtDate, cn } from "@/lib/format";

export const dynamic = "force-dynamic";
export default async function Enquiries() {
  const s = (await getSession())!;
  const st = db();
  const me = st.users.find((u) => u.id === s.uid);
  const list = st.enquiries.filter((e) => can(s.role, "properties.manage") || st.properties.find((p) => p.id === e.propertyId)?.agentId === me?.agentId);
  return (
    <div>
      <h1 className="h-display text-[28px]">Enquiries</h1>
      <p className="text-[13px] text-ink-400">{list.length} enquiries · personal data — access restricted by role and logged.</p>
      <div className="mt-5 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[860px] text-[13px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-2.5 font-medium">Date</th><th className="font-medium">Type</th><th className="font-medium">Listing</th><th className="font-medium">Contact</th><th className="font-medium">Message</th><th className="font-medium">Status</th><th className="font-medium">Actions</th></tr></thead>
          <tbody>{list.map((e) => (
            <tr key={e.id} className="border-t border-line align-top">
              <td className="whitespace-nowrap p-2.5 text-[12px]">{fmtDate(e.createdAt)}</td>
              <td className="p-2.5">{e.type}{e.preferredDate ? <div className="text-[11.5px] text-ink-400">{e.preferredDate}</div> : null}</td>
              <td className="p-2.5">{e.propertyId ? <Link className="link" href={`/dubai/property/${e.propertyId}`}>{e.propertyId}</Link> : e.buildingId ?? "—"}</td>
              <td className="p-2.5">{e.name}<div className="text-[11.5px] text-ink-400">{e.email}{e.phone ? ` · ${e.phone}` : ""}</div></td>
              <td className="max-w-[260px] p-2.5 text-[12.5px]">{e.message}</td>
              <td className="p-2.5"><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", e.status === "new" ? "bg-navy-50 text-navy" : e.status === "contacted" ? "bg-amber-50 text-amber-700" : "bg-mist text-ink-500")}>{e.status}</span></td>
              <td className="p-2.5"><div className="flex gap-1">{e.status !== "contacted" ? <ActionButton url="/api/admin/enquiries" body={{ id: e.id, status: "contacted" }} label="Contacted" /> : null}{e.status !== "closed" ? <ActionButton url="/api/admin/enquiries" body={{ id: e.id, status: "closed" }} label="Close" /> : null}</div></td>
            </tr>
          ))}</tbody>
        </table>
        {!list.length ? <p className="p-6 text-center text-ink-400">No enquiries yet.</p> : null}
      </div>
    </div>
  );
}
