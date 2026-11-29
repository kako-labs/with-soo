// Photo storage on Netlify Blobs. Production and previews use different stores
// (UPLOADS_STORE) so a preview can never overwrite production photos.
import { randomUUID } from "node:crypto";
import { getStore } from "@netlify/blobs";
import type { Viewer } from "@/server/auth";

export const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
/** Netlify functions accept about 4.5 MB of binary body; the browser already shrinks photos to 1280px. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const store = () => getStore({ name: process.env.UPLOADS_STORE || "uploads-preview", consistency: "strong" });

/** Blobs key prefix owned by a viewer. */
export const ownPrefix = (viewer: Pick<Viewer, "id" | "kind" | "sandboxId">) =>
  viewer.kind === "guest" && viewer.sandboxId ? `sandbox/${viewer.sandboxId}/` : `u/${viewer.id}/`;

export async function saveImage(data: Uint8Array, type: string, viewer: Viewer): Promise<{ key: string; url: string }> {
  const ext = IMAGE_TYPES[type];
  if (!ext) throw new Error("Unsupported image type");
  const key = `${ownPrefix(viewer)}${randomUUID()}.${ext}`;
  await store().set(key, data.slice().buffer, { metadata: { contentType: type } });
  return { key, url: `/api/uploads/${key}` };
}

export async function readImage(key: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  const found = await store().getWithMetadata(key, { type: "arrayBuffer" });
  if (!found) return null;
  const type = typeof found.metadata.contentType === "string" ? found.metadata.contentType : "application/octet-stream";
  return { body: found.data as ArrayBuffer, type };
}

/** Deletes every photo under a prefix (used when a demo sandbox expires). */
export async function deleteImagesByPrefix(prefix: string): Promise<number> {
  const s = store();
  const { blobs } = await s.list({ prefix });
  await Promise.all(blobs.map((b) => s.delete(b.key)));
  return blobs.length;
}
