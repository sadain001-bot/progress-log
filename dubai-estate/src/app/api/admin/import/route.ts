import { NextResponse, type NextRequest } from "next/server";
import Papa from "papaparse";
import { mutate, audit, newId } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, guardMutation, HttpError, clientIp } from "@/lib/server/security";
import { PropertyInput, buildProperty } from "@/lib/server/admin";
import type { Property } from "@/lib/types";

/** Bulk CSV import with row-level validation. ?dryRun=1 validates without writing. */
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "import", 10);
  const s = await requirePermission("import.run");
  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "CSV file required");
  if (file.size > 2 * 1024 * 1024) throw new HttpError(413, "Max 2 MB per import");
  if (!/\.csv$/i.test(file.name)) throw new HttpError(415, "Upload a .csv file (export Excel sheets as CSV UTF-8)");
  const dry = req.nextUrl.searchParams.get("dryRun") === "1";
  const parsed = Papa.parse<Record<string, string>>(await file.text(), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim() });
  if (parsed.data.length > 2000) throw new HttpError(413, "Max 2,000 rows per import");
  const errors: { row: number; message: string }[] = [];
  const ok: Property[] = [];
  parsed.data.forEach((raw, idx) => {
    const row = idx + 2; // header is row 1
    const cleaned = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "string" ? v.trim().replace(/^'/, "") : v]).filter(([, v]) => v !== ""));
    const r = PropertyInput.safeParse({ ...cleaned, status: cleaned.status ?? "pending" });
    if (!r.success) { errors.push({ row, message: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }); return; }
    const { property, errors: e } = buildProperty(r.data);
    if (!property) { errors.push({ row, message: e.join("; ") }); return; }
    if (ok.some((p) => p.communityId === property.communityId && p.buildingId === property.buildingId && p.bedrooms === property.bedrooms && p.sizeSqft === property.sizeSqft && p.price === property.price)) { errors.push({ row, message: "Duplicate of another row in this file" }); return; }
    ok.push({ ...property, dataSourceId: "src-platform-listings" });
  });
  const log = { id: newId("imp"), at: new Date().toISOString(), actorEmail: s.email, entity: "properties" as const, fileName: file.name.slice(0, 120), rowsTotal: parsed.data.length, rowsImported: dry ? 0 : ok.length, rowsRejected: errors.length, errors: errors.slice(0, 200), dataSourceId: "src-platform-listings" };
  if (!dry) {
    mutate((st) => { st.properties.unshift(...ok); st.importLogs.unshift(log); });
    audit({ id: s.uid, email: s.email }, "import.properties", "import", log.id, `${ok.length} imported, ${errors.length} rejected`, clientIp(req));
  }
  return NextResponse.json({ ok: true, dryRun: dry, valid: ok.length, rejected: errors.length, errors: errors.slice(0, 200), preview: ok.slice(0, 5).map((p) => ({ id: p.id, title: p.title, price: p.price, status: p.status })) });
});
