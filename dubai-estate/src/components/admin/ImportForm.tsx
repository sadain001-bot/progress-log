"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Res = { dryRun: boolean; valid: number; rejected: number; errors: { row: number; message: string }[]; preview: { id: string; title: string; price: number; status: string }[] };

export function ImportForm() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [res, setRes] = useState<Res | null>(null);
  const [err, setErr] = useState<string | null>(null);
  async function run(dry: boolean) {
    if (!file) return;
    const fd = new FormData(); fd.append("file", file);
    setErr(null);
    const r = await fetch(`/api/admin/import${dry ? "?dryRun=1" : ""}`, { method: "POST", body: fd });
    const d = await r.json();
    if (!r.ok) { setErr(d.error ?? "Import failed"); return; }
    setRes(d);
    if (!dry) router.refresh();
  }
  return (
    <div>
      <input type="file" accept=".csv,text/csv" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setRes(null); }} className="text-[13px]" />
      <div className="mt-3 flex gap-2">
        <button disabled={!file} onClick={() => run(true)} className="chip disabled:opacity-50">1. Validate (dry run)</button>
        <button disabled={!file || !res?.dryRun || !res.valid} onClick={() => run(false)} className="rounded-xl bg-navy px-4 text-[13px] font-semibold text-white disabled:opacity-40">2. Import {res?.dryRun ? res.valid : ""} valid rows</button>
      </div>
      {err ? <p className="mt-2 text-[13px] text-red-600">{err}</p> : null}
      {res ? (
        <div className="mt-4 rounded-xl border border-line p-4 text-[13px]">
          <div className="font-semibold">{res.dryRun ? "Validation result" : "Import complete"}: <span className="text-emerald-700">{res.valid} valid</span> · <span className="text-red-600">{res.rejected} rejected</span></div>
          {res.errors.length ? <ul className="mt-2 max-h-56 overflow-y-auto text-[12.5px] text-red-700">{res.errors.map((e) => <li key={e.row}>Row {e.row}: {e.message}</li>)}</ul> : null}
          {res.preview.length ? <ul className="mt-2 text-[12.5px] text-ink-500">{res.preview.map((p) => <li key={p.id}>{p.id} · {p.title} · AED {p.price.toLocaleString()} · {p.status}</li>)}</ul> : null}
        </div>
      ) : null}
    </div>
  );
}
