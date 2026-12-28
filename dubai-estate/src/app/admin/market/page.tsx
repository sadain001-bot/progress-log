import { AdminForm, Field } from "@/components/admin/AdminClient";
import { DataBadge } from "@/components/ui/DataBadge";
import { db } from "@/lib/server/store";
import { DATA_SOURCES } from "@/lib/data/developers";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export default function Market() {
  const s = db();
  const series = s.marketSeries.filter((m) => m.scope !== "building");
  const name = (m: (typeof series)[number]) => (m.scope === "city" ? "Dubai (city)" : s.communities.find((c) => c.id === m.scopeId)?.name ?? m.scopeId);
  return (
    <div className="space-y-6">
      <h1 className="h-display text-[28px]">Market data</h1>
      <p className="text-[13px] text-ink-400">Historical series powering trend charts. Each series carries a source and verification level. Asking-basis and transaction-basis series are stored separately and never blended. “Verified” is only allowed for official sources.</p>
      <div className="card p-5"><h2 className="mb-3 font-semibold">Add / update a quarterly data point</h2>
        <AdminForm url="/api/admin/market" submitLabel="Save data point">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Series" name="seriesId" required options={series.map((m) => [m.id, `${name(m)} · ${m.basis}`])} /><Field label="Period (YYYY-Qn)" name="period" required placeholder="2026-Q4" />
            <Field label="Source" name="dataSourceId" required options={DATA_SOURCES.map((d) => [d.id, d.name])} />
            <Field label="Avg AED / sq ft" name="avgSalePsf" type="number" required /><Field label="Avg sale price (AED)" name="avgSalePrice" type="number" required /><Field label="Avg annual rent (AED)" name="avgAnnualRent" type="number" required />
            <Field label="Verification" name="verification" required options={[["indicative", "Indicative"], ["estimated", "Estimated"], ["verified", "Verified (official only)"], ["demo", "Demo"]]} />
          </div>
        </AdminForm>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[700px] text-[13px]">
          <thead className="bg-mist text-left text-[12px] text-ink-500"><tr><th className="p-2.5 font-medium">Series</th><th className="font-medium">Basis</th><th className="font-medium">Points</th><th className="font-medium">Latest</th><th className="font-medium">Source</th><th className="font-medium">Verification</th><th className="font-medium">Updated</th></tr></thead>
          <tbody>{series.map((m) => { const last = m.points.at(-1); return <tr key={m.id} className="border-t border-line"><td className="p-2.5 font-medium">{name(m)}</td><td className="p-2.5">{m.basis}</td><td className="p-2.5">{m.points.length}</td><td className="p-2.5">{last ? `${last.period}: AED ${last.avgSalePsf}/sq ft` : "—"}</td><td className="p-2.5 text-[12px]">{DATA_SOURCES.find((d) => d.id === m.dataSourceId)?.name ?? m.dataSourceId}</td><td className="p-2.5"><DataBadge v={m.verification} /></td><td className="p-2.5 text-[12px]">{fmtDate(m.updatedAt)}</td></tr>; })}</tbody>
        </table>
      </div>
    </div>
  );
}
