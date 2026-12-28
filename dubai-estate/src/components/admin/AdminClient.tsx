"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/format";

export async function adminFetch(url: string, method: string, body?: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const r = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
}
export const errText = (d: Record<string, unknown>) => (d.issues as { path: string; message: string }[] | undefined)?.map((i) => (i.path ? `${i.path}: ${i.message}` : i.message)).join(" · ") ?? (d.error as string) ?? "Request failed";

/** Button that calls an admin API, shows errors and refreshes the server-rendered page. */
export function ActionButton({ url, method = "PATCH", body, label, confirm: confirmMsg, prompt: promptMsg, promptKey, variant = "default" }: { url: string; method?: string; body?: Record<string, unknown>; label: string; confirm?: string; prompt?: string; promptKey?: string; variant?: "default" | "primary" | "danger" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col">
      <button
        disabled={busy}
        onClick={async () => {
          if (confirmMsg && !window.confirm(confirmMsg)) return;
          let payload = body;
          if (promptMsg) { const v = window.prompt(promptMsg); if (v === null) return; payload = { ...body, [promptKey ?? "value"]: promptKey === "price" ? Number(v.replace(/[^0-9.]/g, "")) : v }; }
          setBusy(true); setErr(null);
          const r = await adminFetch(url, method, payload);
          setBusy(false);
          if (!r.ok) setErr(errText(r.data)); else router.refresh();
        }}
        className={cn("rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition disabled:opacity-50", variant === "primary" ? "bg-navy text-white hover:bg-navy-600" : variant === "danger" ? "bg-red-50 text-red-700 hover:bg-red-100" : "border border-line bg-white hover:bg-mist")}
      >{busy ? "…" : label}</button>
      {err ? <span className="mt-1 max-w-[260px] text-[11px] text-red-600">{err}</span> : null}
    </span>
  );
}

/** Generic JSON form posting to an admin endpoint. */
export function AdminForm({ url, method = "POST", fixed, children, submitLabel }: { url: string; method?: string; fixed?: Record<string, unknown>; children: React.ReactNode; submitLabel: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const obj: Record<string, unknown> = { ...fixed };
        new FormData(form).forEach((v, k) => { if (typeof v === "string" && v !== "") obj[k] = v; });
        setBusy(true);
        const r = await adminFetch(url, method, obj);
        setBusy(false);
        if (r.ok) { setMsg({ ok: true, text: `Saved${r.data.id ? ` (${r.data.id})` : ""}` }); form.reset(); router.refresh(); }
        else setMsg({ ok: false, text: errText(r.data) });
      }}
      className="space-y-3"
    >
      {children}
      <div className="flex items-center gap-3">
        <button disabled={busy} className="h-10 rounded-xl bg-navy px-5 text-[13.5px] font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : submitLabel}</button>
        {msg ? <span className={cn("text-[13px]", msg.ok ? "text-emerald-700" : "text-red-600")}>{msg.text}</span> : null}
      </div>
    </form>
  );
}

export function Field({ label, name, type = "text", required, defaultValue, options, placeholder, step }: { label: string; name: string; type?: string; required?: boolean; defaultValue?: string | number; options?: [string, string][]; placeholder?: string; step?: string }) {
  return (
    <label className="block">
      <span className="label">{label}{required ? " *" : ""}</span>
      {options ? <select name={name} required={required} defaultValue={defaultValue as string} className="input">{!required ? <option value="">—</option> : null}{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : type === "textarea" ? <textarea name={name} required={required} defaultValue={defaultValue} placeholder={placeholder} rows={4} className="input h-auto py-2" />
        : <input name={name} type={type} required={required} defaultValue={defaultValue} placeholder={placeholder} step={step} className="input" />}
    </label>
  );
}
