import { readUpload } from "@/lib/server/uploads";

export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const f = readUpload((await params).name);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.buf), { headers: { "Content-Type": f.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } });
}
