// Who may download an uploaded photo (spec §7-2).
// "public" may be cached by the CDN for everyone, so only photos of real users or samples
// shared to the community qualify; demo-sandbox photos are never publicly cached.
import { and, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { Viewer } from "@/server/auth";
import { visibleAuthor } from "@/server/db/visibility";
import { isMember } from "@/server/membership";
import { ownPrefix } from "@/server/storage";

const { attempts, users, messages } = schema;
export const UPLOAD_KEY = /^(?:u|sandbox)\/[\w-]+\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/;

export async function imageAccess(viewer: Viewer | null, key: string): Promise<"public" | "private" | null> {
  if (!UPLOAD_KEY.test(key)) return null;
  const db = getDb();
  const rows = await db.select({ a: attempts, u: users }).from(attempts).innerJoin(users, eq(users.id, attempts.userId))
    .where(eq(attempts.imageKey, key));
  if (!rows.length) return viewer && key.startsWith(ownPrefix(viewer)) ? "private" : null;

  if (rows.some(({ a, u }) => a.visibility === "community" && u.kind !== "guest" && u.kind !== "template")) return "public";
  if (!viewer) return null;
  if (rows.some(({ a }) => a.userId === viewer.id)) return "private";

  const ids = rows.map(({ a }) => a.id);
  const visible = await db.select({ a: attempts }).from(attempts).innerJoin(users, eq(users.id, attempts.userId))
    .where(and(inArray(attempts.id, ids), visibleAuthor(viewer)));
  if (visible.some(({ a }) => a.visibility === "community")) return "private";
  if (viewer.role === "creator" && visible.some(({ a }) => a.sentToCreator)) return "private";

  const attached = await db.select({ id: messages.id }).from(messages).innerJoin(users, eq(users.id, messages.userId))
    .where(and(inArray(messages.attemptId, ids), visibleAuthor(viewer)));
  if (attached.length && (await isMember(viewer.id))) return "private";
  return null;
}
