"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminFetch, errText } from "./AdminClient";
import type { Property } from "@/lib/types";

interface Opts { communities: { slug: string; name: string }[]; buildings: { slug: string; name: string; communitySlug: string }[]; agents: { id: string; name: string }[]; canPublish: boolean; ownAgentId?: string }

export function PropertyForm({ opts, initial }: { opts: Opts; initial?: Property & { communitySlug: string; buildingSlug?: string } }) {
  const router = useRouter();
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [community, setCommunity] = useState(initial?.communitySlug ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const fd = new FormData();
    Array.from(files).slice(0, 8).forEach((f) => fd.append("images", f));
    const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await r.json();
    if (r.ok) setImages((x) => [...x, ...d.urls]); else setErr(d.error ?? "Upload failed");
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: Record<string, unknown> = Object.fromEntries([...fd.entries()].filter(([, v]) => v !== ""));
    data.images = images;
    data.permitVerified = fd.get("permitVerified") === "on";
    data.isDemo = fd.get("isDemo") === "on";
    setBusy(true); setErr(null);
    const r = initial ? await adminFetch("/api/admin/properties", "PATCH", { id: initial.id, action: "update", data }) : await adminFetch("/api/admin/properties", "POST", data);
    setBusy(false);
    if (r.ok) router.push("/admin/properties"); else setErr(errText(r.data));
  }
  const i = initial;
  const sel = (name: string, label: string, o: [string, string][], dv?: string, req = true) => <label><span className="label">{label}</span><select name={name} defaultValue={dv} required={req} className="input">{!req ? <option value="">—</option> : null}{o.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>;
  const inp = (name: string, label: string, dv?: string | number, type = "text", req = true) => <label><span className="label">{label}</span><input name={name} type={type} defaultValue={dv} required={req} className="input" /></label>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">Title</span><input name="title" required minLength={5} defaultValue={i?.title} className="input" /></label>
        {sel("transaction", "Transaction", [["sale", "Sale"], ["rent", "Rent (annual)"]], i?.transaction)}
        {sel("propertyType", "Type", [["apartment", "Apartment"], ["studio", "Studio"], ["villa", "Villa"], ["townhouse", "Townhouse"], ["penthouse", "Penthouse"], ["commercial", "Commercial"]], i?.propertyType)}
        {sel("completion", "Completion", [["ready", "Ready"], ["off-plan", "Off-plan"]], i?.completion)}
        {sel("furnishing", "Furnishing", [["unfurnished", "Unfurnished"], ["semi-furnished", "Semi-furnished"], ["furnished", "Furnished"]], i?.furnishing)}
        {inp("price", "Price (AED)", i?.price, "number")}
        {inp("sizeSqft", "Size (sq ft)", i?.sizeSqft, "number")}
        {inp("bedrooms", "Bedrooms (0 = studio)", i?.bedrooms ?? 1, "number")}
        {inp("bathrooms", "Bathrooms", i?.bathrooms ?? 1, "number")}
        <label><span className="label">Community</span><select name="communitySlug" required value={community} onChange={(e) => setCommunity(e.target.value)} className="input"><option value="" disabled>Select…</option>{opts.communities.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
        {sel("buildingSlug", "Building", opts.buildings.filter((b) => b.communitySlug === community).map((b) => [b.slug, b.name]), i?.buildingSlug, false)}
        {sel("agentId", "Agent", opts.agents.filter((a) => !opts.ownAgentId || a.id === opts.ownAgentId).map((a) => [a.id, a.name]), i?.agentId ?? opts.ownAgentId)}
        {sel("status", "Status", (opts.canPublish ? [["pending", "Pending review"], ["published", "Published"], ["draft", "Draft"], ["archived", "Archived"]] : [["pending", "Submit for review"], ["draft", "Draft"]]) as [string, string][], i?.status === "rejected" ? "pending" : i?.status)}
        {inp("floor", "Floor", i?.floor, "number", false)}
        {inp("view", "View", i?.view, "text", false)}
        {inp("parkingSpaces", "Parking spaces", i?.parkingSpaces ?? 1, "number", false)}
        {inp("permitNumber", "DLD advertising permit (Trakheesi)", i?.permitNumber, "text", false)}
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="permitVerified" defaultChecked={i?.permitVerified} disabled={!opts.canPublish} />Permit verified against DLD</label>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="isDemo" defaultChecked={i?.isDemo} />Demo record</label>
        <label className="sm:col-span-2"><span className="label">Description</span><textarea name="description" required minLength={10} rows={5} defaultValue={i?.description} className="input h-auto py-2" /></label>
      </div>
      <div>
        <span className="label">Photographs</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => upload(e.target.files)} className="text-[13px]" />
        <div className="mt-2 flex flex-wrap gap-2">{images.map((u) => <span key={u} className="inline-flex items-center gap-1 rounded-lg bg-mist px-2 py-1 text-[11.5px]">{u.slice(-24)}<button type="button" onClick={() => setImages((x) => x.filter((y) => y !== u))} className="text-red-600" aria-label="Remove image">×</button></span>)}</div>
      </div>
      {err ? <p className="rounded-lg bg-red-50 p-3 text-[13px] text-red-700">{err}</p> : null}
      <button disabled={busy} className="h-11 rounded-xl bg-navy px-6 text-[14px] font-semibold text-white disabled:opacity-60">{busy ? "Saving…" : initial ? "Save changes" : "Create listing"}</button>
    </form>
  );
}
