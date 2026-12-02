import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getSession } from "@/lib/auth";
import { rateLimit, TOO_MANY } from "@/lib/rate-limit";

export const runtime = "nodejs";
const MAX = 4 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Photo upload to Vercel Blob. Needs BLOB_READ_WRITE_TOKEN (added automatically when Blob storage is connected). */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session?.user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  if (!(await rateLimit(`upload:${session.user.id}`, 40, 3600))) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Photo upload isn't switched on yet. Paste an image link instead." }, { status: 503 });
  }
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file received" }, { status: 400 });
  if (!TYPES.includes(file.type)) return NextResponse.json({ error: "Use a JPG, PNG or WebP image" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Image is too large (max 4MB)" }, { status: 400 });
  // Check the file really is an image (the browser-reported type can be faked).
  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const isWebp = String.fromCharCode(...head.slice(0, 4)) === "RIFF" && String.fromCharCode(...head.slice(8, 12)) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) return NextResponse.json({ error: "That file isn't a valid image" }, { status: 400 });
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const blob = await put(`uploads/${session.user.id}/${Date.now()}.${ext}`, file, { access: "public", contentType: file.type, addRandomSuffix: true });
  return NextResponse.json({ url: blob.url });
}
