import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, mutate, audit } from "@/lib/server/store";
import { requirePermission } from "@/lib/server/auth";
import { handler, parseJson, guardMutation, HttpError, clientIp } from "@/lib/server/security";

const Body = z.object({
  seriesId: z.string().max(120),
  period: z.string().regex(/^\d{4}-Q[1-4]$/, "Use YYYY-Qn"),
  avgSalePsf: z.coerce.number().positive().max(20000),
  avgAnnualRent: z.coerce.number().positive().max(5e6),
  avgSalePrice: z.coerce.number().positive().max(1e9),
  dataSourceId: z.string().max(60),
  verification: z.enum(["verified", "indicative", "estimated", "demo"]),
});
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "admin", 60);
  const s = await requirePermission("market.manage");
  const b = await parseJson(req, Body);
  const ser = db().marketSeries.find((m) => m.id === b.seriesId);
  if (!ser) throw new HttpError(404, "Series not found");
  if (b.verification === "verified" && !["src-dld-transactions", "src-ejari"].includes(b.dataSourceId)) throw new HttpError(422, "Only official sources can be marked verified");
  const pt = { period: b.period, avgSalePsf: b.avgSalePsf, avgAnnualRent: b.avgAnnualRent, avgSalePrice: b.avgSalePrice, grossYield: +((b.avgAnnualRent / b.avgSalePrice) * 100).toFixed(2) };
  mutate(() => {
    const i = ser.points.findIndex((p) => p.period === pt.period);
    if (i >= 0) ser.points[i] = pt; else ser.points.push(pt);
    ser.points.sort((a, c) => a.period.localeCompare(c.period));
    ser.dataSourceId = b.dataSourceId; ser.verification = b.verification; ser.updatedAt = new Date().toISOString(); ser.isDemo = b.verification === "demo";
  });
  audit({ id: s.uid, email: s.email }, "market.upsert", "market_series", ser.id, `${pt.period} psf ${pt.avgSalePsf} (${b.verification})`, clientIp(req));
  return NextResponse.json({ ok: true });
});
