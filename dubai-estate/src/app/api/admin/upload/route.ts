import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/lib/server/auth";
import { handler, guardMutation, clientIp } from "@/lib/server/security";
import { saveImages } from "@/lib/server/uploads";
import { audit } from "@/lib/server/store";

export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "upload", 30);
  const s = await requirePermission("properties.own");
  const fd = await req.formData();
  const urls = await saveImages(fd.getAll("images").filter((x): x is File => x instanceof File));
  audit({ id: s.uid, email: s.email }, "upload.images", "upload", String(urls.length), undefined, clientIp(req));
  return NextResponse.json({ ok: true, urls });
});
