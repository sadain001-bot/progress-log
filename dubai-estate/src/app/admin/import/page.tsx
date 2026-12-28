import { ImportForm } from "@/components/admin/ImportForm";
import { db } from "@/lib/server/store";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export default function ImportPage() {
  const logs = db().importLogs;
  return (
    <div className="space-y-6">
      <h1 className="h-display text-[28px]">Import / export</h1>
      <div className="card p-5">
        <h2 className="font-semibold">Bulk import listings (CSV)</h2>
        <p className="mt-1 text-[13px] text-ink-500">Export Excel sheets as “CSV UTF-8”. Run a <b>validation dry-run</b> first: every row is checked for required fields, valid community/building/agent references, plausible price per sq ft, permit rules and duplicates. Imported rows default to <i>pending</i>.</p>
        <div className="mt-3 flex flex-wrap gap-2 text-[13px]"><a className="chip" href="/api/admin/export?template=1">Download CSV template</a><a className="chip" href="/api/admin/export">Export all listings</a><a className="chip" href="/api/admin/export?status=published">Export published</a></div>
        <div className="mt-4"><ImportForm /></div>
      </div>
      <div className="card p-5">
        <h2 className="font-semibold">Import log</h2>
        {logs.length ? <table className="mt-3 w-full text-[13px]"><thead className="text-left text-[12px] text-ink-400"><tr><th className="py-1.5 font-medium">When</th><th className="font-medium">File</th><th className="font-medium">By</th><th className="font-medium">Rows</th><th className="font-medium">Imported</th><th className="font-medium">Rejected</th></tr></thead>
          <tbody>{logs.map((l) => <tr key={l.id} className="border-t border-line"><td className="py-1.5">{fmtDate(l.at)}</td><td>{l.fileName}</td><td>{l.actorEmail}</td><td>{l.rowsTotal}</td><td className="text-emerald-700">{l.rowsImported}</td><td className="text-red-600">{l.rowsRejected}</td></tr>)}</tbody></table> : <p className="mt-2 text-ink-400">No imports yet.</p>}
      </div>
    </div>
  );
}
