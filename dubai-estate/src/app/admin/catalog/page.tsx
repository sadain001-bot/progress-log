import { AdminForm, Field } from "@/components/admin/AdminClient";
import { db } from "@/lib/server/store";

export const dynamic = "force-dynamic";
export default function Catalog() {
  const s = db();
  const coms = s.communities.map((c) => [c.slug, c.name] as [string, string]);
  const devs = s.developers.map((d) => [d.slug, d.name] as [string, string]);
  return (
    <div className="space-y-8">
      <div><h1 className="h-display text-[28px]">Areas, buildings, projects & developers</h1><p className="text-[13px] text-ink-400">{s.communities.length} communities · {s.buildings.length} buildings · {s.projects.length} projects · {s.developers.length} developers. Duplicate names/locations are rejected. New records are marked “indicative” until verified.</p></div>
      <section className="card p-5"><h2 className="mb-3 font-semibold">Add building</h2>
        <AdminForm url="/api/admin/catalog" fixed={{ kind: "building" }} submitLabel="Add building">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name" name="name" required /><Field label="Community" name="communitySlug" required options={coms} /><Field label="Developer" name="developerSlug" required options={devs} />
            <Field label="Longitude" name="lng" type="number" step="0.000001" required placeholder="55.2700" /><Field label="Latitude" name="lat" type="number" step="0.000001" required placeholder="25.1900" />
            <Field label="Type" name="buildingType" required options={[["residential-tower", "Residential tower"], ["mid-rise", "Mid-rise"], ["villa-cluster", "Villa cluster"], ["townhouse-cluster", "Townhouse cluster"], ["mixed-use", "Mixed-use"], ["commercial-tower", "Commercial tower"]]} />
            <Field label="Status" name="completionStatus" required options={[["ready", "Ready"], ["off-plan", "Off-plan"]]} /><Field label="Completion year (if verified)" name="completionYear" type="number" /><Field label="Floors (if verified)" name="floors" type="number" />
          </div>
          <Field label="Description" name="description" type="textarea" required />
        </AdminForm>
      </section>
      <section className="card p-5"><h2 className="mb-3 font-semibold">Add project</h2>
        <AdminForm url="/api/admin/catalog" fixed={{ kind: "project" }} submitLabel="Add project">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Name" name="name" required /><Field label="Community" name="communitySlug" required options={coms} /><Field label="Developer" name="developerSlug" required options={devs} />
            <Field label="Status" name="status" required options={[["launched", "Launched"], ["under-construction", "Under construction"], ["completed", "Completed"], ["master-community", "Master community"]]} /><Field label="Handover year" name="handoverYear" type="number" />
          </div>
          <Field label="Description" name="description" type="textarea" required />
        </AdminForm>
      </section>
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5"><h2 className="mb-3 font-semibold">Add community</h2>
          <AdminForm url="/api/admin/catalog" fixed={{ kind: "community" }} submitLabel="Add community">
            <Field label="Name" name="name" required /><Field label="Tagline" name="tagline" required />
            <div className="grid grid-cols-3 gap-3"><Field label="Centre lng" name="lng" type="number" step="0.000001" required /><Field label="Centre lat" name="lat" type="number" step="0.000001" required /><Field label="Approx. radius km" name="radiusKm" type="number" step="0.1" defaultValue={1.2} /></div>
            <Field label="Description" name="description" type="textarea" required />
            <p className="text-[12px] text-ink-400">An approximate outline is generated; replace it with official GeoJSON when available (see docs).</p>
          </AdminForm>
        </div>
        <div className="card p-5"><h2 className="mb-3 font-semibold">Add developer</h2>
          <AdminForm url="/api/admin/catalog" fixed={{ kind: "developer" }} submitLabel="Add developer">
            <Field label="Name" name="name" required /><Field label="Website" name="website" type="url" /><Field label="Description" name="description" type="textarea" required />
          </AdminForm>
        </div>
      </section>
    </div>
  );
}
