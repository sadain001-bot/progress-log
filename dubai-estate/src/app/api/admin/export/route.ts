import type { NextRequest } from "next/server";
import { db, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, clientIp } from "@/lib/server/security";
import { toCsv, CSV_COLUMNS } from "@/lib/server/admin";

export const GET = handler(async (req: NextRequest) => {
  const s = await requirePermission("import.run");
  if (req.nextUrl.searchParams.get("template") === "1") {
    const sample = ["2-Bed Apartment for Sale in Example Tower", "Bright corner unit, vacant on transfer", "sale", "apartment", "ready", "1450000", "2", "2", "1210", "unfurnished", "business-bay", "", "agt-1", "12", "Canal view", "1", "1234567", "pending"];
    return new Response([CSV_COLUMNS.join(","), sample.map((v) => (/[",]/.test(v) ? `"${v}"` : v)).join(",")].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="listings-template.csv"' } });
  }
  const status = req.nextUrl.searchParams.get("status");
  const rows = db().properties.filter((p) => !status || p.status === status);
  audit({ id: s.uid, email: s.email }, "export.properties", "export", String(rows.length), status ?? "all", clientIp(req));
  return new Response("\uFEFF" + toCsv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="listings-${new Date().toISOString().slice(0, 10)}.csv"` } });
});
