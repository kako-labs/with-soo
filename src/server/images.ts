// Who may download an uploaded photo (spec §7-2).
// "public" may be cached by the CDN for everyone, so only photos of real users or samples
// shared to the community (and covers of real creators' published challenges) qualify;
// demo-sandbox photos are never publicly cached.
import { and, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { Viewer } from "@/server/auth";
import { visibleAuthor } from "@/server/db/visibility";
import { isMember } from "@/server/membership";
import { ownPrefix } from "@/server/storage";

const { attempts, users, messages, challenges } = schema;
export const UPLOAD_PREFIX = "/api/uploads/";
export const UPLOAD_KEY = /^(?:u|sandbox)\/[\w-]+\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/;

type Access = "public" | "private" | null;
type ViewerLookup = () => Promise<Viewer | null>;

/**
 * `who` is called only when the answer depends on the viewer, so public photos are served
 * without an Identity call or a user lookup.
 */
export async function imageAccess(who: ViewerLookup, key: string): Promise<Access> {
  if (!UPLOAD_KEY.test(key)) return null;
  const db = getDb();
  const rows = await db.select({ a: attempts, u: users }).from(attempts).innerJoin(users, eq(users.id, attempts.userId))
    .where(eq(attempts.imageKey, key));
  if (!rows.length) return coverAccess(who, key);

  if (rows.some(({ a, u }) => a.visibility === "community" && u.kind !== "guest" && u.kind !== "template")) return "public";
  const viewer = await who();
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

/** A photo no attempt uses: a challenge cover, or a fresh upload only its uploader may see. */
async function coverAccess(who: ViewerLookup, key: string): Promise<Access> {
  const covers = await getDb().select({ c: challenges, u: users }).from(challenges).innerJoin(users, eq(users.id, challenges.creatorId))
    .where(and(isNull(challenges.deletedAt), or(eq(challenges.cover, UPLOAD_PREFIX + key), eq(challenges.image, UPLOAD_PREFIX + key))));
  // Only the creator's own uploads count, so a cover cannot point at someone else's photo.
  const own = covers.filter(({ u }) => key.startsWith(ownPrefix({ id: u.id, kind: u.kind === "guest" ? "guest" : "real", sandboxId: u.sandboxId })));
  if (own.some(({ c, u }) => u.kind === "real" && c.status !== "draft")) return "public";
  const viewer = await who();
  if (!viewer) return null;
  if (key.startsWith(ownPrefix(viewer))) return "private";
  if (!own.length) return null;
  const visible = await getDb().select({ id: users.id }).from(users)
    .where(and(inArray(users.id, own.map(({ u }) => u.id)), visibleAuthor(viewer), ne(users.kind, "template")));
  return own.some(({ c, u }) => c.status !== "draft" && visible.some((v) => v.id === u.id)) ? "private" : null;
}
