import { redirect } from "next/navigation";
import { db } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { can } from "@/lib/rbac";

export const dynamic = "force-dynamic";
export default async function Audit({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const s = (await getSession())!;
  if (!can(s.role, "audit.view")) redirect("/admin");
  const q = ((await searchParams).q ?? "").toLowerCase();
  const logs = db().auditLogs.filter((a) => !q || `${a.action} ${a.actorEmail} ${a.entityId} ${a.detail ?? ""}`.toLowerCase().includes(q)).slice(0, 500);
  return (
    <div>
      <h1 className="h-display text-[28px]">Audit log</h1>
      <p className="text-[13px] text-ink-400">Append-only record of authentication, listing, approval, pricing, role, import/export and catalog actions (latest 500 shown). In production, stream to immutable storage (see docs).</p>
      <form className="mt-4"><input name="q" defaultValue={q} placeholder="Filter by action, user, entity…" className="input h-9 max-w-sm" /></form>
      <div className="mt-4 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[820px] text-[12.5px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-2.5 font-medium">Time (UTC)</th><th className="font-medium">Actor</th><th className="font-medium">Action</th><th className="font-medium">Entity</th><th className="font-medium">Detail</th><th className="font-medium">IP</th></tr></thead>
          <tbody>{logs.map((a) => <tr key={a.id} className="border-t border-line"><td className="whitespace-nowrap p-2.5 font-mono text-[11.5px]">{a.at.replace("T", " ").slice(0, 19)}</td><td className="p-2.5">{a.actorEmail}</td><td className="p-2.5 font-medium">{a.action}</td><td className="p-2.5">{a.entity}:{a.entityId}</td><td className="p-2.5 text-ink-500">{a.detail}</td><td className="p-2.5 text-ink-400">{a.ip}</td></tr>)}</tbody>
        </table>
        {!logs.length ? <p className="p-6 text-center text-ink-400">No events.</p> : null}
      </div>
    </div>
  );
}
