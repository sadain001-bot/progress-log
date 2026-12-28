/**
 * Secure image uploads: size limit, magic-byte sniffing (never trust client MIME/extension),
 * random server-side names, stored outside /public. Swap for Supabase Storage / S3 in production.
 */
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { HttpError } from "./security";

const DIR = path.join(process.env.DATA_DIR || path.join(process.cwd(), ".data"), "uploads");
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES = 8;

function sniff(buf: Buffer): "jpg" | "png" | "webp" | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  return null;
}

export async function saveImages(files: File[]): Promise<string[]> {
  if (files.length > MAX_IMAGES) throw new HttpError(400, `Maximum ${MAX_IMAGES} photos`);
  fs.mkdirSync(DIR, { recursive: true });
  const out: string[] = [];
  for (const f of files) {
    if (f.size === 0) continue;
    if (f.size > MAX_IMAGE_BYTES) throw new HttpError(413, `${f.name.slice(0, 40)} exceeds 5 MB`);
    const buf = Buffer.from(await f.arrayBuffer());
    const ext = sniff(buf);
    if (!ext) throw new HttpError(415, "Only JPEG, PNG or WebP images are accepted");
    const name = `${randomBytes(16).toString("hex")}.${ext}`;
    fs.writeFileSync(path.join(DIR, name), buf);
    out.push(`/api/uploads/${name}`);
  }
  return out;
}

export function readUpload(name: string): { buf: Buffer; type: string } | null {
  if (!/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(name)) return null; // blocks path traversal
  const p = path.join(DIR, name);
  if (!fs.existsSync(p)) return null;
  const ext = name.split(".").pop()!;
  return { buf: fs.readFileSync(p), type: ext === "jpg" ? "image/jpeg" : `image/${ext}` };
}
