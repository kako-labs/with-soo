// Read models for the screens. Every query filters authors with visibleAuthor(viewer),
// so demo sandboxes, real users and samples never leak into each other.
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb, schema } from "@/server/db";
import type { Viewer } from "@/server/auth";
import { pickNote, realOnly, visibleAuthor, type NoteCandidate } from "@/server/db/visibility";
import { isMember, membersAmong } from "@/server/membership";
import { activeChallenges, toStudioChallenge, visibleChallenges } from "@/server/catalog";
import { koreanDate } from "@/lib/challenge-catalog";
import { overviewSample } from "@/lib/studio-sample";
import type {
  ChatMessage, CommunityPost, Poll, PostKind, PreviewState, StudioChallenge, StudioRecord, StudioStats, Submission,
} from "@/lib/types";

const { users, attempts, reactions, likes, votes, polls, pollOptions, messages, messageHearts } = schema;
type AttemptRow = typeof attempts.$inferSelect;

export const photoUrl = (a: Pick<AttemptRow, "imageKey" | "imageUrl">) => (a.imageKey ? `/api/uploads/${a.imageKey}` : a.imageUrl);
const initial = (name: string) => name.slice(0, 1).toUpperCase();
const postKind = (a: AttemptRow): PostKind => (a.parentId ? "again" : a.path === "soo" ? "first" : "own");
const LABELS: Record<PostKind, string> = { first: "My first try", own: "Made it mine", again: "Tried again" };

export function toSubmission(a: AttemptRow): Submission {
  return {
    id: a.id, challenge: a.challengeId, title: a.title, note: a.note,
    privacy: a.visibility, youtube: a.youtubeConsent, request: a.sentToCreator, image: photoUrl(a), filename: a.filename,
    path: a.path, parentId: a.parentId ?? "", createdAt: a.createdAt.getTime(),
  };
}

/** Notes on the given attempts written by creators the viewer may see. */
async function notesOn(viewer: Viewer, attemptIds: string[]): Promise<Map<string, NoteCandidate[]>> {
  const out = new Map<string, NoteCandidate[]>();
  if (!attemptIds.length) return out;
  const rows = await getDb()
    .select({ attemptId: reactions.attemptId, text: reactions.text, creatorId: users.id, kind: users.kind, sandboxId: users.sandboxId })
    .from(reactions)
    .innerJoin(users, eq(users.id, reactions.creatorId))
    .where(and(inArray(reactions.attemptId, attemptIds), visibleAuthor(viewer)));
  for (const r of rows) {
    out.set(r.attemptId, [...(out.get(r.attemptId) ?? []),
      { creatorId: r.creatorId, creatorKind: r.kind, creatorSandboxId: r.sandboxId, text: r.text }]);
  }
  return out;
}

async function community(viewer: Viewer): Promise<CommunityPost[]> {
  const db = getDb();
  const rows = await db.select({ a: attempts, u: users }).from(attempts).innerJoin(users, eq(users.id, attempts.userId))
    .where(and(eq(attempts.visibility, "community"), visibleAuthor(viewer))).orderBy(desc(attempts.createdAt));
  const ids = rows.map((r) => r.a.id);
  const likeRows = ids.length
    ? await db.select({ attemptId: likes.attemptId, n: count() }).from(likes).innerJoin(users, eq(users.id, likes.userId))
      .where(and(inArray(likes.attemptId, ids), visibleAuthor(viewer))).groupBy(likes.attemptId)
    : [];
  const likeCount = new Map(likeRows.map((r) => [r.attemptId, Number(r.n)]));
  const notes = await notesOn(viewer, ids);
  return rows.map(({ a, u }) => {
    const kind = postKind(a);
    return {
      id: a.id, userId: u.id, createdAt: a.createdAt.getTime(), mine: u.id === viewer.id, sample: u.kind === "persona",
      challenge: a.challengeId, name: u.name, initial: initial(u.name), color: u.color, image: photoUrl(a),
      ratio: a.imageRatio ?? undefined, title: a.headline || a.title, kind, label: LABELS[kind], duration: "",
      likes: a.seedLikeCount + (likeCount.get(a.id) ?? 0), place: a.place || u.place, note: a.note,
      twist: a.twist ?? undefined, sooPick: pickNote(notes.get(a.id) ?? [], viewer),
    };
  });
}

export async function openPoll(): Promise<Poll | null> {
  const db = getDb();
  const [poll] = await db.select().from(polls).where(eq(polls.status, "open")).orderBy(desc(polls.opensAt)).limit(1);
  if (!poll) return null;
  const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, poll.id)).orderBy(pollOptions.position);
  return { id: poll.id, question: poll.question, options: options.map((o) => ({ id: o.id, label: o.label, image: o.image })) };
}

export async function loadStateFor(viewer: Viewer): Promise<PreviewState> {
  const db = getDb();
  const mine = await db.select().from(attempts).where(eq(attempts.userId, viewer.id)).orderBy(desc(attempts.createdAt));
  const myLikes = await db.select({ attemptId: likes.attemptId }).from(likes).where(eq(likes.userId, viewer.id));
  const poll = await openPoll();
  const [myVote] = poll
    ? await db.select({ optionId: votes.optionId }).from(votes).where(and(eq(votes.pollId, poll.id), eq(votes.userId, viewer.id)))
    : [];
  const notes = await notesOn(viewer, mine.map((a) => a.id));
  const creatorReplies: Record<string, string> = {};
  for (const a of mine) {
    const text = pickNote(notes.get(a.id) ?? [], viewer);
    if (text) creatorReplies["local:" + a.id] = text;
  }
  return {
    viewer: { name: viewer.name, kind: viewer.kind, role: viewer.role },
    challenges: await activeChallenges(viewer),
    community: await community(viewer),
    circle: await isMember(viewer.id),
    likes: myLikes.map((l) => l.attemptId),
    vote: myVote?.optionId ?? "",
    poll,
    submissions: mine.map(toSubmission),
    creatorReplies,
  };
}

const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Seoul" });

/** Photos fans sent to Soo, as the creator viewer may see them. */
export async function creatorQueueFor(viewer: Viewer): Promise<{ records: StudioRecord[]; replies: Record<string, string> }> {
  const db = getDb();
  const rows = await db.select({ a: attempts, u: users }).from(attempts).innerJoin(users, eq(users.id, attempts.userId))
    .where(and(eq(attempts.sentToCreator, true), visibleAuthor(viewer))).orderBy(desc(attempts.createdAt));
  const parentIds = rows.map((r) => r.a.parentId).filter((x): x is string => !!x);
  const parents = parentIds.length ? await db.select().from(attempts).where(inArray(attempts.id, parentIds)) : [];
  const records: StudioRecord[] = rows.map(({ a, u }) => {
    const p = parents.find((x) => x.id === a.parentId && x.userId === a.userId && (x.sentToCreator || x.visibility === "community"));
    return {
      id: "local:" + a.id, author: u.name, title: a.title, image: photoUrl(a), firstImage: p ? photoUrl(p) : "",
      note: a.note, firstNote: p?.note || "", firstDay: p ? day(p.createdAt) : undefined, day: day(a.createdAt),
      yt: a.youtubeConsent, visibility: a.visibility, request: true, changed: !!p, sourceId: a.id, fanId: u.id,
      challenge: a.challengeId, createdAt: a.createdAt.getTime(), ratio: a.imageRatio ?? undefined, sample: u.kind === "persona",
    };
  });
  const notes = await notesOn(viewer, rows.map((r) => r.a.id));
  const replies: Record<string, string> = {};
  for (const { a } of rows) {
    const text = pickNote(notes.get(a.id) ?? [], viewer);
    if (text) replies["local:" + a.id] = text;
  }
  return { records, replies };
}

/** Overview numbers: real users only for real creators, the own sandbox for a demo Soo. */
export async function studioStatsFor(viewer: Viewer): Promise<StudioStats> {
  const db = getDb();
  const scope = viewer.kind === "guest" && viewer.sandboxId ? eq(users.sandboxId, viewer.sandboxId) : realOnly();
  const voteRows = await db.select({ optionId: votes.optionId }).from(votes).innerJoin(users, eq(users.id, votes.userId))
    .where(and(scope, eq(users.role, "fan")));
  const fans = await db.select({ id: users.id }).from(users).where(and(scope, eq(users.role, "fan")));
  const members = await membersAmong(fans.map((f) => f.id));
  const photos = await db.select({ challenge: attempts.challengeId, title: attempts.title, createdAt: attempts.createdAt })
    .from(attempts).innerJoin(users, eq(users.id, attempts.userId)).where(scope);
  const votesByOption: Record<string, number> = {};
  for (const v of voteRows) votesByOption[v.optionId] = (votesByOption[v.optionId] ?? 0) + 1;
  const photosByChallenge: Record<string, number> = {};
  const photosChallengeTitles: Record<string, string> = {};
  const dailyCounts: Record<string, number> = {};
  for (const p of photos) {
    photosByChallenge[p.challenge] = (photosByChallenge[p.challenge] ?? 0) + 1;
    photosChallengeTitles[p.challenge] = p.title;
    const date = koreanDate(p.createdAt);
    dailyCounts[date] = (dailyCounts[date] ?? 0) + 1;
  }
  const today = new Date(`${koreanDate()}T12:00:00+09:00`).getTime();
  const dailyPhotos = Array.from({ length: 7 }, (_, i) => {
    const date = koreanDate(today - (6 - i) * 86_400_000);
    return { date, count: dailyCounts[date] ?? 0 };
  });
  const stats: StudioStats = { votes: votesByOption, members: members.size, photos: photos.length, photosByChallenge, photosChallengeTitles, dailyPhotos };
  return viewer.kind === "guest" ? withSample(stats) : stats;
}

const addCounts = (a: Record<string, number>, b: Record<string, number>): Record<string, number> =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, (a[k] ?? 0) + (b[k] ?? 0)]));

/** Demo studio: sample business numbers plus what this sandbox did, so the screen looks like a running service. */
function withSample(stats: StudioStats): StudioStats {
  const s = overviewSample;
  const last = s.members.length - 1;
  const members = s.members.map((m, i) => (i === last ? m + stats.members : m));
  const samplePhotos = Object.values(s.photosByChallenge).reduce((a, b) => a + b, 0);
  return {
    ...stats,
    members: members[last],
    votes: addCounts(s.votes, stats.votes),
    photosByChallenge: addCounts(s.photosByChallenge, stats.photosByChallenge),
    photos: stats.photos + samplePhotos,
    dailyPhotos: stats.dailyPhotos.map((d, i) => ({ ...d, count: d.count + (s.dailyPhotos[i] ?? 0) })),
    sample: { months: s.months, members, revenue: members.map((m) => Math.round(m * s.price)) },
  };
}

export async function studioChallengesFor(viewer: Viewer): Promise<StudioChallenge[]> {
  const rows = await visibleChallenges(viewer);
  const custom = rows.filter((r) => !r.isStarter).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  const starters = rows.filter((r) => r.isStarter).sort((a, b) => a.position - b.position);
  return [...custom, ...starters].map(toStudioChallenge);
}

/** One lounge channel, oldest first (last 100 messages the viewer may see). */
export async function channelFor(viewer: Viewer, channel: string): Promise<ChatMessage[]> {
  const db = getDb();
  const rows = await db.select({ m: messages, u: users }).from(messages).innerJoin(users, eq(users.id, messages.userId))
    .where(and(eq(messages.channel, channel), visibleAuthor(viewer))).orderBy(desc(messages.createdAt)).limit(100);
  const ids = rows.map((r) => r.m.id);
  const fanOf = alias(users, "heart_author");
  const heartRows = ids.length
    ? await db.select({ messageId: messageHearts.messageId, userId: messageHearts.userId }).from(messageHearts)
      .innerJoin(fanOf, eq(fanOf.id, messageHearts.userId)).where(and(inArray(messageHearts.messageId, ids), visibleAuthor(viewer, fanOf)))
    : [];
  const attached = rows.map((r) => r.m.attemptId).filter((x): x is string => !!x);
  const photos = attached.length ? await db.select().from(attempts).where(inArray(attempts.id, attached)) : [];
  const members = await membersAmong([...new Set(rows.map((r) => r.u.id))]);
  return rows.map(({ m, u }) => {
    const photo = photos.find((p) => p.id === m.attemptId);
    const hearts = heartRows.filter((h) => h.messageId === m.id);
    return {
      id: m.id, author: u.name, initial: initial(u.name), color: u.color, mine: u.id === viewer.id,
      circle: u.role === "creator" || members.has(u.id), soo: u.role === "creator", sample: u.kind === "persona",
      text: m.text, image: photo ? photoUrl(photo) : "", tag: photo?.challengeId,
      hearts: m.seedHeartCount + hearts.length, hearted: hearts.some((h) => h.userId === viewer.id),
      createdAt: m.createdAt.getTime(),
    };
  }).sort((a, b) => a.createdAt - b.createdAt);
}
