import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { recommend } from "@/lib/server/recommend";
import { handler, parseJson, guardMutation } from "@/lib/server/security";

const Body = z.object({ budget: z.number().positive().max(1e9), transaction: z.enum(["sale", "rent"]), beds: z.number().int().min(0).max(4).optional(), communities: z.array(z.string().max(80)).max(5).optional(), objective: z.enum(["yield", "growth", "live", "balanced"]) });
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "reco", 30);
  return NextResponse.json({ items: recommend(await parseJson(req, Body)) });
});
