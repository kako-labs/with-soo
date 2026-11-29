// GET /api/uploads/<key>: serves a stored photo to the people allowed to see it.
import { getViewer } from "@/server/auth";
import { imageAccess } from "@/server/images";
import { readImage } from "@/server/storage";

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(_req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const key = (await ctx.params).key.join("/");
  const access = await imageAccess(await getViewer(), key);
  if (!access) return notFound();
  const image = await readImage(key);
  if (!image) return notFound();
  return new Response(image.body, {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": access === "public" ? "public, max-age=31536000, immutable" : "private, no-store",
    },
  });
}
