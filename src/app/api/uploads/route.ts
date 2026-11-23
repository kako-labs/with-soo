// 사진 올리기: POST /api/uploads (form-data "file") → { url }
// 브라우저에서 긴 변 1280px JPEG로 줄인 뒤 보낸다 (components/compose/prepareImage.ts).
import { currentUser } from "@/server/auth";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, saveImage } from "@/server/storage";

export async function POST(req: Request) {
  await currentUser();
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No photo" }, { status: 400 });
  if (!IMAGE_TYPES[file.type]) return Response.json({ error: "Photos only (JPG, PNG, WebP)" }, { status: 415 });
  if (file.size > MAX_IMAGE_BYTES) return Response.json({ error: "Photo is too large" }, { status: 413 });
  const url = await saveImage(Buffer.from(await file.arrayBuffer()), file.type);
  return Response.json({ url });
}
