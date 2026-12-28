import { AdminForm, Field, ActionButton } from "@/components/admin/AdminClient";
import { db } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export default function Agents() {
  const s = db();
  return (
    <div className="space-y-6">
      <h1 className="h-display text-[28px]">Agents</h1>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-2.5 font-medium">Name</th><th className="font-medium">Agency (ORN)</th><th className="font-medium">BRN</th><th className="font-medium">Contact</th><th className="font-medium">Listings</th><th className="font-medium">Status</th><th /></tr></thead>
          <tbody>{s.agents.map((a) => { const ag = s.agencies.find((x) => x.id === a.agencyId); return (
            <tr key={a.id} className="border-t border-line"><td className="p-2.5 font-medium">{a.name}</td><td className="p-2.5">{ag?.name} <span className="text-ink-400">({ag?.orn})</span></td><td className="p-2.5">{a.brn}</td><td className="p-2.5 text-[12px]">{a.phone}<br />{a.email}</td><td className="p-2.5">{s.properties.filter((p) => p.agentId === a.id).length}</td><td className="p-2.5">{a.active ? "Active" : "Inactive"}</td>
              <td className="p-2.5"><ActionButton url="/api/admin/agents" body={{ id: a.id, active: !a.active }} label={a.active ? "Deactivate" : "Activate"} variant={a.active ? "danger" : "default"} /></td></tr>); })}</tbody>
        </table>
      </div>
      <div className="card p-5"><h2 className="mb-3 font-semibold">Add agent</h2>
        <AdminForm url="/api/admin/agents" submitLabel="Add agent">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Full name" name="name" required /><Field label="Agency" name="agencyId" required options={s.agencies.map((a) => [a.id, a.name])} /><Field label="RERA BRN" name="brn" required />
            <Field label="Phone" name="phone" required placeholder="+9715…" /><Field label="Email" name="email" type="email" required /><Field label="Languages (comma separated)" name="languages" required />
          </div>
        </AdminForm>
      </div>
    </div>
  );
}
