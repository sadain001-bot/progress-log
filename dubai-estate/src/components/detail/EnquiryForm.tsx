"use client";
import { useState } from "react";
import { CalendarDays, MessageSquare, PhoneCall, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/format";

export function EnquiryForm({ propertyId, buildingId, defaultMessage }: { propertyId?: string; buildingId?: string; defaultMessage: string }) {
  const [type, setType] = useState<"enquiry" | "viewing" | "callback">("enquiry");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending"); setError(null);
    const body = { propertyId, buildingId, type, name: fd.get("name"), email: fd.get("email"), phone: fd.get("phone"), message: fd.get("message"), preferredDate: fd.get("preferredDate") ?? "", consent: fd.get("consent") === "on", website: fd.get("website") };
    const r = await fetch("/api/enquiries", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) setState("done");
    else { const d = await r.json().catch(() => ({})); setError(d.issues?.[0]?.message ?? d.error ?? "Could not send enquiry"); setState("idle"); }
  }
  if (state === "done") return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
      <div className="mt-2 font-semibold text-emerald-800">Request sent</div>
      <p className="mt-1 text-[13px] text-emerald-700">It has been logged in the admin enquiry queue. (Demo: no real agent will contact you.)</p>
    </div>
  );
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-mist p-1" role="group" aria-label="Request type">
        {([["enquiry", "Enquire", MessageSquare], ["viewing", "Viewing", CalendarDays], ["callback", "Call back", PhoneCall]] as const).map(([v, l, I]) => (
          <button type="button" key={v} onClick={() => setType(v)} aria-pressed={type === v} className={cn("inline-flex items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-semibold", type === v ? "bg-white text-navy shadow-sm" : "text-ink-500")}><I className="h-3.5 w-3.5" />{l}</button>
        ))}
      </div>
      <input name="name" required minLength={2} maxLength={80} className="input" placeholder="Full name" autoComplete="name" />
      <input name="email" type="email" required className="input" placeholder="Email" autoComplete="email" />
      <input name="phone" type="tel" maxLength={25} pattern="[+0-9 ()\-]*" className="input" placeholder="Phone (optional)" autoComplete="tel" />
      {type === "viewing" ? <input name="preferredDate" type="date" required className="input" min={new Date().toISOString().slice(0, 10)} aria-label="Preferred viewing date" /> : null}
      <textarea name="message" required minLength={5} maxLength={2000} rows={3} defaultValue={defaultMessage} className="input h-auto py-2.5" aria-label="Message" />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-2 text-[12px] text-ink-500"><input type="checkbox" name="consent" required className="mt-0.5" />I agree my details are shared with the listing agent to respond to this request, per the privacy notice (UAE PDPL).</label>
      {error ? <p className="text-[13px] text-red-600">{error}</p> : null}
      <button disabled={state === "sending"} className="h-11 w-full rounded-xl bg-navy text-[14px] font-semibold text-white hover:bg-navy-600 disabled:opacity-60">{state === "sending" ? "Sending…" : type === "viewing" ? "Request viewing" : type === "callback" ? "Request call back" : "Send enquiry"}</button>
    </form>
  );
}
