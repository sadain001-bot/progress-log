import { PropertyForm } from "@/components/admin/PropertyForm";
import { getSession } from "@/lib/server/auth";
import { propertyFormOptions } from "@/lib/server/admin-options";

export default async function NewProperty() {
  const s = (await getSession())!;
  return <div><h1 className="h-display text-[28px]">Add property</h1><p className="mb-6 text-[13px] text-ink-400">Listings require a DLD advertising permit before they can be published. Agent-created listings go to review.</p><div className="card p-6"><PropertyForm opts={propertyFormOptions(s)} /></div></div>;
}
