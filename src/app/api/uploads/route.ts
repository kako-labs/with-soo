// POST /api/uploads (form-data "file") → { url }. The browser shrinks photos to a
// 1280px JPEG first (components/compose/prepareImage.ts).
import { getViewer } from "@/server/auth";
import { hit } from "@/server/rate-limit";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, saveImage } from "@/server/storage";

export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return Response.json({ error: "Sign in to share a photo" }, { status: 401 });
  if (!(await hit(`upload:${viewer.id}`, 20, 600))) return Response.json({ error: "Too many photos at once. Try again soon." }, { status: 429 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No photo" }, { status: 400 });
  if (!IMAGE_TYPES[file.type]) return Response.json({ error: "Photos only (JPG, PNG, WebP)" }, { status: 415 });
  if (file.size > MAX_IMAGE_BYTES) return Response.json({ error: "Photo is too large" }, { status: 413 });
  const { url } = await saveImage(new Uint8Array(await file.arrayBuffer()), file.type, viewer);
  return Response.json({ url });
}
