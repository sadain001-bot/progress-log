"use client";
import { useState } from "react";
import { CheckCircle2, ImagePlus } from "lucide-react";

export function SellForm({ communities }: { communities: { id: string; name: string }[] }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [err, setErr] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [ref, setRef] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    const fd = new FormData(e.currentTarget);
    fd.delete("images");
    for (const f of files) fd.append("images", f);
    setState("sending");
    const r = await fetch("/api/submissions", { method: "POST", body: fd });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setRef(d.id); setState("done"); } else { setErr(d.issues ? d.issues.map((i: { path: string; message: string }) => `${i.path}: ${i.message}`).join(" · ") : d.error ?? "Submission failed"); setState("idle"); }
  }
  if (state === "done") return (
    <div className="py-10 text-center">
      <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
      <h2 className="h-display mt-3 text-[24px]">Submission received</h2>
      <p className="mt-2 text-ink-500">Reference <strong>{ref}</strong> is now in the administrator approval queue. It will not be published until reviewed.</p>
    </div>
  );
  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-display text-[17px] font-semibold">Property</legend>
        <label><span className="label">Listing type</span><select name="transaction" className="input" required><option value="sale">For sale</option><option value="rent">For rent</option></select></label>
        <label><span className="label">Property type</span><select name="propertyType" className="input" required><option value="apartment">Apartment</option><option value="studio">Studio</option><option value="villa">Villa</option><option value="townhouse">Townhouse</option><option value="penthouse">Penthouse</option><option value="commercial">Commercial</option></select></label>
        <label><span className="label">Area / community</span><select name="communityId" className="input" required defaultValue=""><option value="" disabled>Select…</option>{communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label><span className="label">Building / project name</span><input name="buildingName" className="input" maxLength={120} placeholder="e.g. Tower name" /></label>
        <label><span className="label">Price (AED) — annual rent if renting</span><input name="price" type="number" min={1} required className="input" /></label>
        <label><span className="label">Size (sq ft)</span><input name="sizeSqft" type="number" min={150} required className="input" /></label>
        <label><span className="label">Bedrooms (0 = studio)</span><input name="bedrooms" type="number" min={0} max={10} defaultValue={1} required className="input" /></label>
        <label><span className="label">Bathrooms</span><input name="bathrooms" type="number" min={1} max={12} defaultValue={1} required className="input" /></label>
        <label className="sm:col-span-2"><span className="label">Description</span><textarea name="description" required minLength={20} maxLength={4000} rows={4} className="input h-auto py-2.5" placeholder="Layout, view, condition, upgrades, availability…" /></label>
        <label><span className="label">Title deed / Oqood no. (optional)</span><input name="titleDeedRef" maxLength={40} className="input" /></label>
        <label><span className="label">Trakheesi permit no. (if issued)</span><input name="permitNumber" maxLength={40} className="input" /></label>
      </fieldset>
      <div>
        <span className="label">Photos (JPEG/PNG/WebP, up to 8 × 5 MB)</span>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line p-6 text-[13px] text-ink-500 hover:border-navy-100">
          <ImagePlus className="h-6 w-6 text-navy" />Click to choose photos
          <input type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 8))} />
        </label>
        {files.length ? <ul className="mt-2 flex flex-wrap gap-2">{files.map((f) => <li key={f.name} className="rounded-lg bg-mist px-2 py-1 text-[12px]">{f.name} · {(f.size / 1024 / 1024).toFixed(1)} MB</li>)}</ul> : null}
      </div>
      <fieldset className="grid gap-3 sm:grid-cols-3">
        <legend className="mb-2 font-display text-[17px] font-semibold">Your contact details</legend>
        <input name="ownerName" required minLength={2} className="input" placeholder="Full name" autoComplete="name" />
        <input name="ownerEmail" type="email" required className="input" placeholder="Email" autoComplete="email" />
        <input name="ownerPhone" type="tel" required className="input" placeholder="+971…" autoComplete="tel" />
      </fieldset>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-2 text-[12.5px] text-ink-500"><input type="checkbox" name="consent" required className="mt-0.5" />I confirm I am the owner or authorised to market this property, and consent to my data being processed to review this submission.</label>
      {err ? <p className="rounded-lg bg-red-50 p-3 text-[13px] text-red-700">{err}</p> : null}
      <button disabled={state === "sending"} className="h-12 w-full rounded-xl bg-navy text-[15px] font-semibold text-white hover:bg-navy-600 disabled:opacity-60">{state === "sending" ? "Submitting…" : "Submit for review"}</button>
    </form>
  );
}
