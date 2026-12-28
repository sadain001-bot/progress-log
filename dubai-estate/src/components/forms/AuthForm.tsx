"use client";
import { useState } from "react";
import { cn } from "@/lib/format";

export function AuthForm({ next, initialMode }: { next: string; initialMode: "login" | "register" }) {
  const [mode, setMode] = useState(initialMode);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null); setBusy(true);
    const fd = new FormData(e.currentTarget);
    const body = mode === "login" ? { email: fd.get("email"), password: fd.get("password") } : { name: fd.get("name"), email: fd.get("email"), password: fd.get("password"), consent: fd.get("consent") === "on" };
    const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(d.issues?.map((i: { message: string }) => i.message).join(" · ") ?? d.error ?? "Failed"); return; }
    window.location.href = d.role && d.role !== "user" && next === "/account" ? "/admin" : next;
  }
  return (
    <div>
      <div className="mb-6 grid grid-cols-2 rounded-xl bg-mist p-1">
        {(["login", "register"] as const).map((m) => <button key={m} onClick={() => { setMode(m); setErr(null); }} className={cn("rounded-lg py-2 text-[13.5px] font-semibold", mode === m ? "bg-white shadow-sm" : "text-ink-500")}>{m === "login" ? "Log in" : "Create account"}</button>)}
      </div>
      <form onSubmit={submit} className="space-y-3">
        {mode === "register" ? <input name="name" required minLength={2} className="input" placeholder="Full name" autoComplete="name" /> : null}
        <input name="email" type="email" required className="input" placeholder="Email" autoComplete="email" />
        <input name="password" type="password" required minLength={mode === "register" ? 10 : 1} className="input" placeholder="Password" autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "register" ? <p className="text-[12px] text-ink-400">Min. 10 characters incl. an uppercase letter and a number.</p> : null}
        {mode === "register" ? <label className="flex items-start gap-2 text-[12.5px] text-ink-500"><input type="checkbox" name="consent" required className="mt-0.5" />I agree to the terms and privacy notice.</label> : null}
        {err ? <p className="text-[13px] text-red-600">{err}</p> : null}
        <button disabled={busy} className="h-11 w-full rounded-xl bg-navy text-[14px] font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
      </form>
    </div>
  );
}
