import { notFound } from "next/navigation";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { getSession } from "@/lib/server/auth";
import { propertyFormOptions } from "@/lib/server/admin-options";
import { db } from "@/lib/server/store";
import { can } from "@/lib/rbac";
import { fmtAED, fmtDate } from "@/lib/format";

export default async function EditProperty({ params }: { params: Promise<{ id: string }> }) {
  const s = (await getSession())!;
  const st = db();
  const { id } = await params;
  const p = st.properties.find((x) => x.id === id);
  if (!p) notFound();
  if (!can(s.role, "properties.manage") && p.agentId !== st.users.find((u) => u.id === s.uid)?.agentId) notFound();
  const initial = { ...p, communitySlug: st.communities.find((c) => c.id === p.communityId)!.slug, buildingSlug: st.buildings.find((b) => b.id === p.buildingId)?.slug };
  return (
    <div>
      <h1 className="h-display text-[28px]">Edit {p.id}</h1>
      <p className="mb-6 text-[13px] text-ink-400">Price history: {p.priceHistory.map((h) => `${fmtAED(h.price)} (${fmtDate(h.date)})`).join(" → ")}</p>
      <div className="card p-6"><PropertyForm opts={propertyFormOptions(s)} initial={initial} /></div>
    </div>
  );
}
