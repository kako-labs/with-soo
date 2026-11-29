"use server";

// 화면이 부르는 서버 함수 모음. 누가 부르는지는 늘 auth.ts에서 확인한다
// (서버 함수는 화면 밖에서도 POST로 부를 수 있으므로).
import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import { currentUser, demoMode, requireCreator } from "@/server/auth";
import { challenges } from "@/lib/mock/challenges";
import { posts } from "@/lib/mock/community";
import { wallPosts } from "@/lib/mock/wall";
import { studioSampleIds, studioSampleRecords } from "@/lib/mock/studio";
import { voteOptions } from "@/lib/mock/circle";
import { channels, sampleMessages } from "@/lib/mock/chat";
import { isCalendarDate, koreanDate } from "@/lib/challenge-catalog";
import { activeChallenges, toStudioChallenge } from "@/server/catalog";
import type { ChatMessage, CommunityPost, PreviewState, StudioChallenge, StudioRecord, StudioStats, Submission } from "@/lib/types";

const { users, attempts, reactions, likes, votes, messages, studioChallenges, messageHearts } = schema;

const samplePosts = [...new Map([...posts, ...wallPosts].map((post) => [post.id, post])).values()];

/** Cookie-selected local fans have independent persisted state, only in explicit demo mode. */
async function fanContext() {
  const me = await currentUser();
  const db = await getDb();
  if (demoMode()) {
    await db.insert(users).values({ id: me.id, name: me.id === "olivia" ? "Olivia" : me.id.replace(/-/g, " "), role: "fan" }).onConflictDoNothing();
  }
  const [user] = await db.select().from(users).where(eq(users.id, me.id));
  if (!user) throw new Error("Unknown user");
  return { me, db, user };
}

async function publicCommunity(viewerId: string): Promise<CommunityPost[]> {
  const db = await getDb();
  const rows = await db.select({ a: attempts, name: users.name }).from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId)).where(eq(attempts.visibility, "community")).orderBy(desc(attempts.createdAt));
  const publicIds = rows.map(({ a }) => a.id);
  const replyRows = publicIds.length ? await db.select().from(reactions).where(inArray(reactions.attemptId, publicIds)) : [];
  const replyById = new Map(replyRows.map((r) => [r.attemptId, r.text]));
  const allLikes = await db.select({ postId: likes.postId }).from(likes);
  const counts: Record<string, number> = {};
  for (const like of allLikes) counts[like.postId] = (counts[like.postId] ?? 0) + 1;
  const real: CommunityPost[] = rows.map(({ a, name }) => ({
    id: a.id, userId: a.userId, createdAt: a.createdAt.getTime(), mine: a.userId === viewerId, sample: false,
    challenge: a.challengeId, name, initial: name.slice(0, 1).toUpperCase(), color: "olive", image: a.imageUrl,
    title: a.title, kind: a.parentId ? "again" : "first", label: a.parentId ? "Tried again" : "My first try",
    duration: "", likes: counts[a.id] ?? 0, place: "", note: a.note, sooPick: replyById.get(a.id),
  }));
  const samples = demoMode() ? samplePosts.map((p) => ({ ...p, sample: true, mine: false, likes: p.likes + (counts[p.id] ?? 0) })) : [];
  return [...real, ...samples];
}

type AttemptRow = typeof attempts.$inferSelect;

function toSubmission(a: AttemptRow): Submission {
  return {
    id: a.id,
    challenge: a.challengeId,
    title: a.title,
    note: a.note,
    privacy: a.visibility === "community" ? "community" : "private",
    youtube: a.youtube,
    request: a.request,
    image: a.imageUrl,
    filename: a.filename,
    path: a.path === "pantry" || a.path === "little" ? a.path : "soo",
    parentId: a.parentId ?? "",
    createdAt: a.createdAt.getTime(),
  };
}

/** 지금 사용자의 화면 상태 전부 (앱이 처음 열릴 때 한 번) */
export async function loadState(): Promise<PreviewState> {
  const { me, db, user } = await fanContext();
  const mine = await db.select().from(attempts).where(eq(attempts.userId, me.id)).orderBy(desc(attempts.createdAt));
  const myLikes = await db.select({ postId: likes.postId }).from(likes).where(eq(likes.userId, me.id));
  const [myVote] = await db.select().from(votes).where(eq(votes.userId, me.id));
  // Personal replies belong only to this fan. Public replies are returned by the public feed.
  const ids = mine.map((a) => a.id);
  const replies = ids.length ? await db.select().from(reactions).where(inArray(reactions.attemptId, ids)) : [];
  const own = new Set(mine.map((a) => a.id));
  return {
    challenges: await activeChallenges(),
    community: await publicCommunity(me.id),
    circle: !!user?.circle,
    likes: myLikes.map((l) => l.postId),
    vote: myVote?.optionId ?? "",
    submissions: mine.map(toSubmission),
    // 화면은 내 기록 반응을 "local:<id>" 키로 읽는다 (Studio 기록 id와 같은 모양)
    creatorReplies: Object.fromEntries(replies.map((r) => [own.has(r.attemptId) ? "local:" + r.attemptId : r.attemptId, r.text])),
  };
}

export async function toggleLike(postId: string): Promise<boolean> {
  const id = z.string().min(1).max(80).parse(postId);
  const { me, db } = await fanContext();
  const sample = demoMode() && samplePosts.some((p) => p.id === id);
  if (!sample) {
    const [post] = await db.select({ visibility: attempts.visibility }).from(attempts).where(eq(attempts.id, id));
    if (post?.visibility !== "community") throw new Error("This public post is no longer available");
  }
  const where = and(eq(likes.userId, me.id), eq(likes.postId, id));
  const [existing] = await db.select().from(likes).where(where);
  if (existing) {
    await db.delete(likes).where(where);
    return false;
  }
  await db.insert(likes).values({ userId: me.id, postId: id }).onConflictDoNothing();
  return true;
}

export async function castVote(optionId: string): Promise<void> {
  const id = z.enum(voteOptions.map((o) => o.id) as [string, ...string[]]).parse(optionId);
  const { me, db } = await requireMember();
  await db
    .insert(votes)
    .values({ userId: me.id, optionId: id })
    .onConflictDoUpdate({ target: votes.userId, set: { optionId: id, updatedAt: new Date() } });
}

/**
 * Circle 가입. 지금은 결제 없이 바로 켠다 (미리보기).
 * [인프라 연결 자리] 결제를 붙이면 이 함수는 결제 페이지 주소를 돌려주고,
 * circle 값은 결제 서비스 웹훅에서 바꾼다.
 */
export async function joinCircle(): Promise<void> {
  const { me, db } = await fanContext();
  await db.update(users).set({ circle: true }).where(eq(users.id, me.id));
}

/** 미리보기용 구독 해지 (실서비스에서는 결제 쪽 해지 → 웹훅) */
export async function leaveCircle(): Promise<void> {
  const { me, db } = await fanContext();
  await db.update(users).set({ circle: false }).where(eq(users.id, me.id));
}

const localImage = z.string().regex(/^\/(?:api\/uploads\/[\w.-]+|assets\/(?:[\w-]+\/)*[\w.-]+)$/)
  .refine((value) => !value.split("/").some((part) => part === "." || part === ".."), "Invalid image path");

const attemptInput = z.object({
  /** An unchanged draft reuses this identity when a response is lost. */
  requestId: z.uuid().optional(),
  challenge: z.string().min(1).max(80),
  note: z.string().trim().max(140),
  privacy: z.enum(["private", "community"]),
  youtube: z.boolean(),
  request: z.boolean(),
  /** /api/uploads 로 올린 사진 주소, 또는 샘플 사진(/assets/...) */
  image: localImage,
  filename: z.string().max(200),
});

/** 참여 기록 저장. 재도전 연결과 반응 요청 허용 여부는 서버가 정한다 */
export async function addAttempt(input: z.input<typeof attemptInput>): Promise<Submission> {
  const data = attemptInput.parse(input);
  const { me, db, user } = await fanContext();
  const id = data.requestId ?? randomUUID();
  const [existing] = await db.select().from(attempts).where(eq(attempts.id, id));
  if (existing) {
    if (existing.userId !== me.id) throw new Error("This request identity is already in use");
    return toSubmission(existing);
  }
  const challenge = (await activeChallenges()).find((c) => c.id === data.challenge);
  if (!challenge) throw new Error("This challenge is not available for participation");

  // 같은 도전에 올린 내 가장 최근 기록이 있으면 이어 준다
  const [parent] = await db
    .select({ id: attempts.id })
    .from(attempts)
    .where(and(eq(attempts.userId, me.id), eq(attempts.challengeId, data.challenge)))
    .orderBy(desc(attempts.createdAt))
    .limit(1);

  // SOO에게 보내기: Circle 회원이 체크한 것만. 횟수 제한 없음, 답장은 SOO가 하고 싶을 때 (11/24 결정)
  const request = !!data.request && !!user.circle;

  const [row] = await db
    .insert(attempts)
    .values({
      id,
      userId: me.id,
      challengeId: data.challenge,
      title: challenge.short,
      note: data.note,
      visibility: data.privacy,
      youtube: data.youtube,
      request,
      imageUrl: data.image,
      filename: data.filename,
      parentId: parent?.id ?? null,
    })
    .onConflictDoNothing({ target: attempts.id })
    .returning();
  const saved = row ?? (await db.select().from(attempts).where(eq(attempts.id, id)))[0];
  if (!saved || saved.userId !== me.id) throw new Error("This request identity is already in use");
  return toSubmission(saved);
}

/** 크리에이터 화면: 반응을 요청한 기록 목록 (모든 팬) + 이미 보낸 반응 */
export async function loadCreatorQueue(): Promise<{ records: StudioRecord[]; replies: Record<string, string> }> {
  await requireCreator();
  const db = await getDb();
  const rows = await db
    .select({ a: attempts, author: users.name })
    .from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId))
    .where(eq(attempts.request, true))
    .orderBy(desc(attempts.createdAt));
  const parentIds = rows.map((r) => r.a.parentId).filter((x): x is string => !!x);
  const parents = parentIds.length ? await db.select().from(attempts).where(inArray(attempts.id, parentIds)) : [];
  const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "Asia/Seoul" });

  const real: StudioRecord[] = rows.map(({ a, author }) => {
    const p = parents.find((x) => x.id === a.parentId && x.userId === a.userId && (x.request || x.visibility === "community"));
    return {
      id: "local:" + a.id,
      author,
      title: a.title,
      image: a.imageUrl || challenges[a.challengeId]?.cover || "",
      firstImage: p?.imageUrl || "",
      note: a.note,
      firstNote: p?.note || "",
      firstDay: p ? day(p.createdAt) : undefined,
      day: day(a.createdAt),
      yt: a.youtube,
      visibility: a.visibility === "community" ? "community" : "private",
      request: true,
      changed: !!p,
      sourceId: a.id,
      fanId: a.userId,
      challenge: a.challengeId,
      createdAt: a.createdAt.getTime(),
    };
  });
  // 예시 팬 기록(관리자 화면을 운영하는 모습으로 보이게, 11/27) + 실제 DB 기록
  const samples = demoMode() ? studioSampleRecords() : [];
  const records: StudioRecord[] = [
    ...samples.map((s) => {
      const r: StudioRecord & { presetNote?: string } = { ...s, sample: true };
      delete r.presetNote;
      return r;
    }),
    ...real,
  ];
  const ids = records.map((r) => r.sourceId ?? r.id);
  const sent = ids.length ? await db.select().from(reactions).where(inArray(reactions.attemptId, ids)) : [];
  const replies: Record<string, string> = Object.fromEntries(
    samples.filter((s) => s.presetNote).map((s) => [s.id, s.presetNote as string]),
  );
  for (const r of sent) replies[studioSampleIds.has(r.attemptId) ? r.attemptId : "local:" + r.attemptId] = r.text;
  return { records, replies };
}

/** 크리에이터가 반응 보내기. recordId는 "local:<attemptId>" 또는 가상 팬 id */
export async function sendReply(recordId: string, text: string): Promise<void> {
  const creator = await requireCreator();
  const body = z.string().trim().min(1).max(600).parse(text);
  const id = z.string().min(1).max(80).parse(recordId);
  const db = await getDb();
  if (demoMode()) await db.insert(users).values({ id: creator.id, name: "Soo", role: "creator" }).onConflictDoNothing();
  let attemptId: string;
  if (id.startsWith("local:")) {
    attemptId = id.slice("local:".length);
    const [a] = await db.select({ request: attempts.request }).from(attempts).where(eq(attempts.id, attemptId));
    if (!a?.request) throw new Error("This moment was not sent to Soo");
  } else {
    if (!demoMode() || !studioSampleIds.has(id)) throw new Error("Unknown record");
    attemptId = id;
  }
  await db
    .insert(reactions)
    .values({ attemptId, creatorId: creator.id, text: body })
    .onConflictDoUpdate({ target: reactions.attemptId, set: { text: body, createdAt: new Date() } });
}

/** Stored records only. Membership history and billing are deliberately not inferred. */
export async function loadStudioStats(): Promise<StudioStats> {
  await requireCreator();
  const db = await getDb();
  const voteRows = await db.select({ optionId: votes.optionId }).from(votes);
  const memberRows = await db.select({ id: users.id }).from(users).where(and(eq(users.circle, true), eq(users.role, "fan")));
  const photos = await db.select({ challenge: attempts.challengeId, title: attempts.title, createdAt: attempts.createdAt }).from(attempts);
  const counts: Record<string, number> = {};
  for (const v of voteRows) counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
  const photosByChallenge: Record<string, number> = {};
  const photosChallengeTitles: Record<string, string> = {};
  const dailyCounts: Record<string, number> = {};
  for (const photo of photos) {
    photosByChallenge[photo.challenge] = (photosByChallenge[photo.challenge] ?? 0) + 1;
    photosChallengeTitles[photo.challenge] = photo.title;
    const date = koreanDate(photo.createdAt);
    dailyCounts[date] = (dailyCounts[date] ?? 0) + 1;
  }
  const today = new Date(`${koreanDate()}T12:00:00+09:00`).getTime();
  const dailyPhotos = Array.from({ length: 7 }, (_, index) => {
    const date = koreanDate(today - (6 - index) * 86_400_000);
    return { date, count: dailyCounts[date] ?? 0 };
  });
  return { votes: counts, members: memberRows.length, photos: photos.length, photosByChallenge, photosChallengeTitles, dailyPhotos };
}

/* ── 관리자: 도전 등록 (11/27) ── */

/** 관리자 도전 목록: 처음부터 있던 도전(mock, 공개 중) + SOO가 만든 도전(DB) */
export async function loadStudioChallenges(): Promise<StudioChallenge[]> {
  await requireCreator();
  const db = await getDb();
  const rows = await db.select().from(studioChallenges).orderBy(desc(studioChallenges.updatedAt));
  const builtIn: StudioChallenge[] = Object.values(challenges).map((c) => ({
    id: c.id,
    title: c.title,
    short: c.short,
    category: c.categoryLabel,
    cover: c.cover,
    time: c.time,
    description: c.description,
    tiny: c.tinyText,
    full: c.fullText,
    ingredients: c.ingredients,
    steps: c.steps,
    status: "live",
    startsOn: "",
    builtIn: true,
    updatedAt: 0,
  }));
  return [...rows.map(toStudioChallenge), ...builtIn];
}

const challengeInput = z.object({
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

/** 도전 저장 (새로 만들기·고치기). 공개·예약은 제목·사진·짧은 이름이 있어야 한다 */
export async function saveStudioChallenge(input: z.input<typeof challengeInput>): Promise<StudioChallenge> {
  await requireCreator();
  const data = challengeInput.parse(input);
  if (data.status !== "draft" && (!data.title || !data.short || !data.cover)) throw new Error("A photo, a title and a short name are needed to publish");
  if (data.status === "scheduled" && !data.startsOn) throw new Error("Pick a start date");
  if (data.id && Object.hasOwn(challenges, data.id)) throw new Error("Starter challenges cannot be edited here");
  const db = await getDb();
  const values = {
    title: data.title || "Untitled challenge",
    short: data.short,
    category: data.category,
    cover: data.cover,
    time: data.time,
    description: data.description,
    tiny: data.tiny,
    full: data.full,
    ingredients: data.ingredients.map((i) => (i.link ? { name: i.name, link: i.link } : { name: i.name })),
    steps: data.steps,
    status: data.status,
    startsOn: data.status === "live" && !data.startsOn ? koreanDate() : data.startsOn,
    updatedAt: new Date(),
  };
  if (data.id) {
    const [row] = await db.update(studioChallenges).set(values).where(eq(studioChallenges.id, data.id)).returning();
    if (!row) throw new Error("Challenge not found");
    return toStudioChallenge(row);
  }

  const id = data.requestId ?? randomUUID();
  const [created] = await db.insert(studioChallenges).values({ id, ...values })
    .onConflictDoNothing({ target: studioChallenges.id }).returning();
  // A replay can recover the row even after an explicit edit has updated it.
  const saved = created ?? (await db.select().from(studioChallenges).where(eq(studioChallenges.id, id)))[0];
  if (!saved) throw new Error("Challenge could not be saved");
  return toStudioChallenge(saved);
}

/** 만든 도전 지우기 (처음부터 있던 도전은 못 지운다) */
export async function deleteStudioChallenge(id: string): Promise<void> {
  await requireCreator();
  const key = z.string().min(1).max(80).parse(id);
  const db = await getDb();
  await db.delete(studioChallenges).where(eq(studioChallenges.id, key));
}

const channelId = z.string().refine((id) => channels.some((c) => c.id === id), "Unknown channel");

/** 라운지는 Circle 회원만 (11/25). 아니면 막는다 */
async function requireMember() {
  const { me, db, user } = await fanContext();
  if (!user?.circle) throw new Error("Circle members only");
  return { me, db, user };
}

/** Circle 라운지: 방 하나의 대화 (예시 대화 + DB 메시지, 오래된 것부터) */
export async function loadChannel(channel: string): Promise<ChatMessage[]> {
  const id = channelId.parse(channel);
  const { me, db } = await requireMember();
  const rows = await db
    .select({ m: messages, name: users.name, circle: users.circle })
    .from(messages)
    .innerJoin(users, eq(users.id, messages.userId))
    .where(eq(messages.challengeId, id))
    .orderBy(desc(messages.createdAt))
    .limit(100);
  // 사진을 붙인 메시지는 그 사진이 어느 도전 기록인지 찾아 표시한다
  const imgs = [...new Set(rows.map((r) => r.m.imageUrl).filter(Boolean))];
  const tagged = imgs.length
    ? await db.select({ img: attempts.imageUrl, ch: attempts.challengeId, userId: attempts.userId }).from(attempts).where(inArray(attempts.imageUrl, imgs))
    : [];
  const heartRows = await db.select().from(messageHearts);
  const heartCounts: Record<string, number> = {};
  const mine = new Set<string>();
  for (const heart of heartRows) {
    heartCounts[heart.messageId] = (heartCounts[heart.messageId] ?? 0) + 1;
    if (heart.userId === me.id) mine.add(heart.messageId);
  }
  // Keep sample timestamps stable across polling and restarts.
  const [creator] = await db.select({ createdAt: users.createdAt }).from(users).where(eq(users.id, "soo"));
  const sampleTime = creator?.createdAt.getTime() ?? Date.UTC(2026, 10, 23);
  const samples: ChatMessage[] = (demoMode() ? sampleMessages : []).map((m) => ({
    id: "sample-" + m.id,
    author: m.author,
    initial: m.initial,
    color: m.color,
    mine: false,
    circle: true,
    soo: !!m.soo,
    hearts: (m.hearts ?? 0) + (heartCounts["sample-" + m.id] ?? 0),
    hearted: mine.has("sample-" + m.id),
    sample: true,
    tag: m.tag,
    text: m.text,
    image: m.image ?? "",
    createdAt: sampleTime - m.ago * 60_000,
  }));
  const real: ChatMessage[] = rows.map(({ m, name, circle }) => ({
    id: m.id,
    author: name,
    initial: name.slice(0, 1).toUpperCase(),
    color: "olive",
    mine: m.userId === me.id,
    circle,
    tag: tagged.find((t) => t.img === m.imageUrl && t.userId === m.userId)?.ch,
    hearts: heartCounts[m.id] ?? 0,
    hearted: mine.has(m.id),
    sample: false,
    text: m.text,
    image: m.imageUrl,
    createdAt: m.createdAt.getTime(),
  }));
  return [...samples, ...real].sort((a, b) => a.createdAt - b.createdAt);
}

/** A member's heart is stored once per message and survives reloads. */
export async function toggleMessageHeart(messageId: string): Promise<boolean> {
  const id = z.string().min(1).max(80).parse(messageId);
  const { me, db } = await requireMember();
  const sample = demoMode() && sampleMessages.some((m) => "sample-" + m.id === id);
  if (!sample) {
    const [message] = await db.select({ id: messages.id }).from(messages).where(eq(messages.id, id));
    if (!message) throw new Error("This message is no longer available");
  }
  const where = and(eq(messageHearts.userId, me.id), eq(messageHearts.messageId, id));
  const [existing] = await db.select().from(messageHearts).where(where);
  if (existing) {
    await db.delete(messageHearts).where(where);
    return false;
  }
  await db.insert(messageHearts).values({ userId: me.id, messageId: id }).onConflictDoNothing();
  return true;
}

const messageInput = z.object({
  requestId: z.uuid().optional(),
  channel: channelId,
  text: z.string().trim().min(1).max(500),
  /** 내 기록 사진을 같이 보낼 때 (내 기록에 있는 사진만) */
  image: z.string().max(200).optional(),
});

/** Circle 라운지에 쓰기. Circle 회원만 */
export async function sendMessage(input: z.input<typeof messageInput>): Promise<ChatMessage> {
  const data = messageInput.parse(input);
  const { me, db, user } = await requireMember();
  const id = data.requestId ?? randomUUID();
  const [existing] = await db.select().from(messages).where(eq(messages.id, id));
  const present = async (row: typeof messages.$inferSelect): Promise<ChatMessage> => {
    if (row.userId !== me.id) throw new Error("This request identity is already in use");
    const [photo] = row.imageUrl ? await db.select({ challenge: attempts.challengeId }).from(attempts)
      .where(and(eq(attempts.userId, me.id), eq(attempts.imageUrl, row.imageUrl))).limit(1) : [];
    const heartRows = await db.select().from(messageHearts).where(eq(messageHearts.messageId, row.id));
    return {
      id: row.id, author: user.name, initial: user.name.slice(0, 1).toUpperCase(), color: "olive", mine: true,
      circle: user.circle, tag: photo?.challenge, text: row.text, image: row.imageUrl,
      hearts: heartRows.length, hearted: heartRows.some((heart) => heart.userId === me.id), sample: false,
      createdAt: row.createdAt.getTime(),
    };
  };
  if (existing) return present(existing);
  let image = "";
  if (data.image) {
    const [own] = await db
      .select({ id: attempts.id, ch: attempts.challengeId })
      .from(attempts)
      .where(and(eq(attempts.userId, me.id), eq(attempts.imageUrl, data.image)))
      .limit(1);
    if (!own) throw new Error("Choose a photo from your own moments");
    image = data.image;
  }
  const [row] = await db
    .insert(messages)
    .values({ id, challengeId: data.channel, userId: me.id, text: data.text, imageUrl: image })
    .onConflictDoNothing({ target: messages.id })
    .returning();
  const saved = row ?? (await db.select().from(messages).where(eq(messages.id, id)))[0];
  if (!saved) throw new Error("This message could not be saved");
  return present(saved);
}
