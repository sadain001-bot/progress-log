import { NextResponse, type NextRequest } from "next/server";
import { parseFilters } from "@/lib/search";
import { mapPayload } from "@/lib/server/repo";

export async function GET(req: NextRequest) {
  return NextResponse.json(mapPayload(parseFilters(req.nextUrl.searchParams)));
}
