"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch, errText } from "./AdminClient";

export function SubmissionApprove({ id, permit, agents, buildings }: { id: string; permit?: string; agents: { id: string; name: string }[]; buildings: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!open) return <button onClick={() => setOpen(true)} className="rounded-lg bg-navy px-3 py-1.5 text-[12px] font-semibold text-white">Approve…</button>;
  return (
    <form className="w-64 space-y-2 rounded-xl border border-line p-3" onSubmit={async (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const r = await adminFetch("/api/admin/submissions", "PATCH", { id, decision: "approve", agentId: fd.get("agentId"), buildingSlug: fd.get("buildingSlug") || undefined, permitNumber: fd.get("permitNumber") || undefined, publish: fd.get("publish") === "on", note: fd.get("note") || undefined });
      if (r.ok) router.refresh(); else setErr(errText(r.data));
    }}>
      <select name="agentId" className="input h-9 text-[13px]" aria-label="Assign agent">{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
      <select name="buildingSlug" className="input h-9 text-[13px]" aria-label="Link building"><option value="">No building link</option>{buildings.map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</select>
      <input name="permitNumber" defaultValue={permit} placeholder="Trakheesi permit no." className="input h-9 text-[13px]" />
      <input name="note" placeholder="Review note" className="input h-9 text-[13px]" />
      <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" name="publish" defaultChecked />Publish immediately (requires permit)</label>
      {err ? <p className="text-[11.5px] text-red-600">{err}</p> : null}
      <button className="h-9 w-full rounded-lg bg-navy text-[12.5px] font-semibold text-white">Confirm approval</button>
    </form>
  );
}
