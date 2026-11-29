// Writes the screens make. Callers pass the already-checked viewer (see actions.ts).
// Each write only touches rows the viewer may see (visibleAuthor) and, for creators,
// only challenges from their own world.
import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import type { Viewer } from "@/server/auth";
import { visibleAuthor } from "@/server/db/visibility";
import { isMember } from "@/server/membership";
import { activeChallenges, toStudioChallenge } from "@/server/catalog";
import { channelFor, openPoll, toSubmission } from "@/server/reads";
import { CATEGORY_LABELS, isCalendarDate, koreanDate } from "@/lib/challenge-catalog";
import type { Category, ChatMessage, StudioChallenge, Submission } from "@/lib/types";

const { users, attempts, reactions, likes, votes, challenges, messages, messageHearts } = schema;

const UPLOAD_PREFIX = "/api/uploads/";
const uploadKey = /^(?:u|sandbox)\/[\w-]+\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/;
const localImage = z.string().max(300).refine((value) => {
  if (value.startsWith(UPLOAD_PREFIX)) return uploadKey.test(value.slice(UPLOAD_PREFIX.length));
  return /^\/assets\/(?:[\w-]+\/)*[\w.-]+$/.test(value) && !value.split("/").some((p) => p === "." || p === "..");
}, "Invalid image path");

/** The Blobs key prefix a viewer may attach photos from. */
export const uploadPrefixFor = (viewer: Viewer) =>
  viewer.kind === "guest" && viewer.sandboxId ? `sandbox/${viewer.sandboxId}/` : `u/${viewer.id}/`;

async function requireMember(viewer: Viewer) {
  if (!(await isMember(viewer.id))) throw new Error("Circle members only");
}

/** A visible public attempt, or an error. */
async function visibleAttempt(viewer: Viewer, id: string) {
  const [row] = await getDb().select({ a: attempts }).from(attempts).innerJoin(users, eq(users.id, attempts.userId))
    .where(and(eq(attempts.id, id), visibleAuthor(viewer)));
  return row?.a;
}

export async function toggleLike(viewer: Viewer, postId: string): Promise<boolean> {
  const id = z.string().min(1).max(80).parse(postId);
  const post = await visibleAttempt(viewer, id);
  if (post?.visibility !== "community") throw new Error("This public post is no longer available");
  const db = getDb();
  const where = and(eq(likes.userId, viewer.id), eq(likes.attemptId, id));
  if ((await db.select().from(likes).where(where)).length) {
    await db.delete(likes).where(where);
    return false;
  }
  await db.insert(likes).values({ userId: viewer.id, attemptId: id }).onConflictDoNothing();
  return true;
}

export async function castVote(viewer: Viewer, optionId: string): Promise<void> {
  await requireMember(viewer);
  const poll = await openPoll();
  const option = poll?.options.find((o) => o.id === optionId);
  if (!poll || !option) throw new Error("This vote is closed");
  await getDb().insert(votes).values({ pollId: poll.id, userId: viewer.id, optionId: option.id })
    .onConflictDoUpdate({ target: [votes.pollId, votes.userId], set: { optionId: option.id, updatedAt: new Date() } });
}

export const attemptInput = z.object({
  /** An unchanged draft reuses this identity when a response is lost. */
  requestId: z.uuid().optional(),
  challenge: z.string().min(1).max(80),
  note: z.string().trim().max(140),
  privacy: z.enum(["private", "community"]),
  youtube: z.boolean(),
  request: z.boolean(),
  /** An uploaded photo (/api/uploads/<key>) or a bundled sample (/assets/...). */
  image: localImage,
  filename: z.string().max(200),
});

export async function addAttempt(viewer: Viewer, input: z.input<typeof attemptInput>): Promise<Submission> {
  const data = attemptInput.parse(input);
  const db = getDb();
  const id = data.requestId ?? randomUUID();
  const [existing] = await db.select().from(attempts).where(eq(attempts.id, id));
  if (existing) {
    if (existing.userId !== viewer.id) throw new Error("This request identity is already in use");
    return toSubmission(existing);
  }
  const challenge = (await activeChallenges(viewer)).find((c) => c.id === data.challenge);
  if (!challenge) throw new Error("This challenge is not available for participation");
  const imageKey = data.image.startsWith(UPLOAD_PREFIX) ? data.image.slice(UPLOAD_PREFIX.length) : null;
  if (imageKey && !imageKey.startsWith(uploadPrefixFor(viewer))) throw new Error("Choose a photo you uploaded");

  // A retry links to the newest earlier attempt at the same challenge.
  const [parent] = await db.select({ id: attempts.id }).from(attempts)
    .where(and(eq(attempts.userId, viewer.id), eq(attempts.challengeId, data.challenge)))
    .orderBy(desc(attempts.createdAt)).limit(1);
  // Only Circle members can send to Soo; there is no monthly limit (11/24).
  const sentToCreator = data.request && (await isMember(viewer.id));
  const [row] = await db.insert(attempts).values({
    id, userId: viewer.id, challengeId: data.challenge, parentId: parent?.id ?? null, title: challenge.short,
    note: data.note, visibility: data.privacy, youtubeConsent: data.youtube, sentToCreator,
    imageKey, imageUrl: imageKey ? "" : data.image, filename: data.filename,
  }).onConflictDoNothing({ target: attempts.id }).returning();
  const saved = row ?? (await db.select().from(attempts).where(eq(attempts.id, id)))[0];
  if (!saved || saved.userId !== viewer.id) throw new Error("This request identity is already in use");
  return toSubmission(saved);
}

/** A creator's note on a photo sent to Soo. recordId is "local:<attemptId>". */
export async function sendReply(creator: Viewer, recordId: string, text: string): Promise<void> {
  const body = z.string().trim().min(1).max(600).parse(text);
  const id = z.string().min(1).max(100).parse(recordId);
  if (!id.startsWith("local:")) throw new Error("Unknown record");
  const target = await visibleAttempt(creator, id.slice("local:".length));
  if (!target) throw new Error("Unknown record");
  if (!target.sentToCreator) throw new Error("This moment was not sent to Soo");
  await getDb().insert(reactions).values({ id: randomUUID(), attemptId: target.id, creatorId: creator.id, text: body })
    .onConflictDoUpdate({ target: [reactions.attemptId, reactions.creatorId], set: { text: body, updatedAt: new Date() } });
}

export const challengeInput = z.object({
  id: z.string().min(1).max(80).optional(),
  requestId: z.uuid().optional(),
  title: z.string().trim().max(120),
  short: z.string().trim().max(80),
  category: z.string().trim().min(1).max(40),
  cover: z.union([z.literal(""), localImage]),
  time: z.string().trim().max(40),
  description: z.string().trim().max(600),
  tiny: z.string().trim().max(200),
  full: z.string().trim().max(200),
  ingredients: z
    .array(z.object({ name: z.string().trim().min(1).max(100), link: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]).optional() }))
    .max(20),
  steps: z.array(z.string().trim().min(1).max(300)).max(12),
  status: z.enum(["draft", "scheduled", "live"]),
  startsOn: z.union([z.literal(""), z.string().refine(isCalendarDate, "Choose a valid calendar date")]),
});

const categoryLabel = (value: string) =>
  Object.hasOwn(CATEGORY_LABELS, value) ? CATEGORY_LABELS[value as Category] : value;

/** A challenge this creator may change: not deleted, and from their own world (own sandbox, or real creators). */
async function editableChallenge(creator: Viewer, id: string) {
  const [row] = await getDb().select({ c: challenges, u: users }).from(challenges).innerJoin(users, eq(users.id, challenges.creatorId))
    .where(and(eq(challenges.id, id), isNull(challenges.deletedAt)));
  if (!row) return null;
  if (row.c.isStarter) throw new Error("Starter challenges cannot be edited here");
  const own = creator.kind === "guest" ? row.u.sandboxId === creator.sandboxId : row.u.kind === "real";
  return own ? row.c : null;
}

export async function saveStudioChallenge(creator: Viewer, input: z.input<typeof challengeInput>): Promise<StudioChallenge> {
  const data = challengeInput.parse(input);
  if (data.status !== "draft" && (!data.title || !data.short || !data.cover)) throw new Error("A photo, a title and a short name are needed to publish");
  if (data.status === "scheduled" && !data.startsOn) throw new Error("Pick a start date");
  const db = getDb();
  const values = {
    title: data.title || "Untitled challenge", short: data.short, categoryLabel: categoryLabel(data.category), cover: data.cover,
    timeLabel: data.time, description: data.description, tinyText: data.tiny, fullText: data.full,
    ingredients: data.ingredients.map((i) => (i.link ? { name: i.name, link: i.link } : { name: i.name })),
    steps: data.steps, status: data.status,
    startsOn: data.status === "live" && !data.startsOn ? koreanDate() : data.startsOn || null,
    updatedAt: new Date(),
  };
  if (data.id) {
    if (!(await editableChallenge(creator, data.id))) throw new Error("Challenge not found");
    const [row] = await db.update(challenges).set(values).where(eq(challenges.id, data.id)).returning();
    return toStudioChallenge(row);
  }
  const id = data.requestId ?? randomUUID();
  const [created] = await db.insert(challenges).values({ id, creatorId: creator.id, ...values })
    .onConflictDoNothing({ target: challenges.id }).returning();
  // A replay can recover the row even after an explicit edit has updated it.
  const saved = created ?? (await db.select().from(challenges).where(and(eq(challenges.id, id), eq(challenges.creatorId, creator.id))))[0];
  if (!saved) throw new Error("Challenge could not be saved");
  return toStudioChallenge(saved);
}

/** Soft delete: past attempts keep pointing at the challenge. */
export async function deleteStudioChallenge(creator: Viewer, id: string): Promise<void> {
  const key = z.string().min(1).max(80).parse(id);
  if (!(await editableChallenge(creator, key))) throw new Error("Challenge not found");
  await getDb().update(challenges).set({ deletedAt: new Date() }).where(eq(challenges.id, key));
}

export async function toggleMessageHeart(viewer: Viewer, messageId: string): Promise<boolean> {
  await requireMember(viewer);
  const id = z.string().min(1).max(80).parse(messageId);
  const db = getDb();
  const [visible] = await db.select({ id: messages.id }).from(messages).innerJoin(users, eq(users.id, messages.userId))
    .where(and(eq(messages.id, id), visibleAuthor(viewer)));
  if (!visible) throw new Error("This message is no longer available");
  const where = and(eq(messageHearts.userId, viewer.id), eq(messageHearts.messageId, id));
  if ((await db.select().from(messageHearts).where(where)).length) {
    await db.delete(messageHearts).where(where);
    return false;
  }
  await db.insert(messageHearts).values({ userId: viewer.id, messageId: id }).onConflictDoNothing();
  return true;
}

export const messageInput = z.object({
  requestId: z.uuid().optional(),
  channel: z.string().min(1).max(40),
  text: z.string().trim().min(1).max(500),
  /** One of the sender's own photos (by its URL). */
  image: z.string().max(300).optional(),
});

export async function sendMessage(viewer: Viewer, input: z.input<typeof messageInput>): Promise<ChatMessage> {
  const data = messageInput.parse(input);
  await requireMember(viewer);
  const db = getDb();
  const id = data.requestId ?? randomUUID();
  const present = async (): Promise<ChatMessage> => {
    const [row] = await db.select().from(messages).where(eq(messages.id, id));
    if (!row || row.userId !== viewer.id) throw new Error("This request identity is already in use");
    const shown = (await channelFor(viewer, row.channel)).find((m) => m.id === id);
    if (!shown) throw new Error("This message could not be saved");
    return shown;
  };
  if ((await db.select({ id: messages.id }).from(messages).where(eq(messages.id, id))).length) return present();
  let attemptId: string | null = null;
  if (data.image) {
    const key = data.image.startsWith(UPLOAD_PREFIX) ? data.image.slice(UPLOAD_PREFIX.length) : null;
    const [own] = await db.select({ id: attempts.id }).from(attempts)
      .where(and(eq(attempts.userId, viewer.id), key ? eq(attempts.imageKey, key) : eq(attempts.imageUrl, data.image)))
      .orderBy(desc(attempts.createdAt)).limit(1);
    if (!own) throw new Error("Choose a photo from your own moments");
    attemptId = own.id;
  }
  await db.insert(messages).values({ id, channel: data.channel, userId: viewer.id, text: data.text, attemptId })
    .onConflictDoNothing({ target: messages.id });
  return present();
}
