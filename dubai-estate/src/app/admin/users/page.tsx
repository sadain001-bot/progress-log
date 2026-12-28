import { redirect } from "next/navigation";
import { ActionButton } from "@/components/admin/AdminClient";
import { db } from "@/lib/server/store";
import { getSession } from "@/lib/server/auth";
import { can, ROLE_LABEL, ROLE_MATRIX } from "@/lib/rbac";
import { fmtDate } from "@/lib/format";
import type { Role } from "@/lib/types";

export const dynamic = "force-dynamic";
export default async function Users() {
  const s = (await getSession())!;
  if (!can(s.role, "users.manage")) redirect("/admin");
  const roles = Object.keys(ROLE_LABEL) as Role[];
  return (
    <div className="space-y-6">
      <h1 className="h-display text-[28px]">Users & roles</h1>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-2.5 font-medium">User</th><th className="font-medium">Role</th><th className="font-medium">Created</th><th className="font-medium">Status</th><th className="font-medium">Change role</th><th /></tr></thead>
          <tbody>{db().users.map((u) => (
            <tr key={u.id} className="border-t border-line align-top">
              <td className="p-2.5"><div className="font-medium">{u.name}</div><div className="text-[12px] text-ink-400">{u.email}</div></td>
              <td className="p-2.5">{ROLE_LABEL[u.role]}{u.agentId ? <div className="text-[11px] text-ink-400">agent {u.agentId}</div> : null}</td>
              <td className="p-2.5 text-[12px]">{fmtDate(u.createdAt)}</td>
              <td className="p-2.5">{u.active ? "Active" : "Disabled"}</td>
              <td className="p-2.5"><div className="flex flex-wrap gap-1">{roles.filter((r) => r !== u.role).map((r) => <ActionButton key={r} url="/api/admin/users" body={{ id: u.id, role: r, ...(r === "agent" && !u.agentId ? { agentId: "agt-2" } : {}) }} label={ROLE_LABEL[r]} confirm={`Change ${u.email} to ${ROLE_LABEL[r]}?`} />)}</div></td>
              <td className="p-2.5"><ActionButton url="/api/admin/users" body={{ id: u.id, active: !u.active }} label={u.active ? "Disable" : "Enable"} variant={u.active ? "danger" : "default"} /></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold">Role permission matrix</h2>
        <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[760px] text-[12px]"><thead><tr className="text-left text-ink-400"><th className="py-1.5 font-medium">Permission</th>{roles.map((r) => <th key={r} className="font-medium">{ROLE_LABEL[r]}</th>)}</tr></thead>
          <tbody>{ROLE_MATRIX.super_admin.map((p) => <tr key={p} className="border-t border-line"><td className="py-1.5 font-mono">{p}</td>{roles.map((r) => <td key={r}>{ROLE_MATRIX[r].includes(p) ? "✓" : "—"}</td>)}</tr>)}</tbody></table></div>
        <p className="mt-2 text-[12px] text-ink-400">Controls: users cannot change their own role; at least one active Super Admin is enforced; all changes are audit-logged.</p>
      </div>
    </div>
  );
}
