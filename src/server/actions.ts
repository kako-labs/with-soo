"use server";

// 화면이 부르는 서버 함수 모음. 누가 부르는지는 늘 auth.ts에서 확인한다
// (서버 함수는 화면 밖에서도 POST로 부를 수 있으므로).
import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import { currentUser, requireCreator } from "@/server/auth";
import { challenges } from "@/lib/mock/challenges";
import { studioSamples } from "@/lib/mock/community";
import { studioSampleIds, studioSampleRecords } from "@/lib/mock/studio";
import { voteOptions } from "@/lib/mock/circle";
import { channels, sampleMessages } from "@/lib/mock/chat";
import type { ChallengeStatus, ChatMessage, PreviewState, StudioChallenge, StudioRecord, StudioStats, Submission } from "@/lib/types";

const { users, attempts, reactions, likes, votes, messages, studioChallenges } = schema;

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
  const me = await currentUser();
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, me.id));
  const mine = await db.select().from(attempts).where(eq(attempts.userId, me.id)).orderBy(desc(attempts.createdAt));
  const myLikes = await db.select({ postId: likes.postId }).from(likes).where(eq(likes.userId, me.id));
  const [myVote] = await db.select().from(votes).where(eq(votes.userId, me.id));
  // 내 기록에 온 반응 + 가상 팬(mock) 기록에 온 반응
  const ids = [...mine.map((a) => a.id), ...studioSamples.map((s) => s.id)];
  const replies = ids.length ? await db.select().from(reactions).where(inArray(reactions.attemptId, ids)) : [];
  const own = new Set(mine.map((a) => a.id));
  return {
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
  const me = await currentUser();
  const db = await getDb();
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
  const me = await currentUser();
  const db = await getDb();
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
  const me = await currentUser();
  const db = await getDb();
  await db.update(users).set({ circle: true }).where(eq(users.id, me.id));
}

/** 미리보기용 구독 해지 (실서비스에서는 결제 쪽 해지 → 웹훅) */
export async function leaveCircle(): Promise<void> {
  const me = await currentUser();
  const db = await getDb();
  await db.update(users).set({ circle: false }).where(eq(users.id, me.id));
}

const attemptInput = z.object({
  challenge: z.string().refine((id) => !!challenges[id], "Unknown challenge"),
  note: z.string().trim().max(140),
  privacy: z.enum(["private", "community"]),
  youtube: z.boolean(),
  request: z.boolean(),
  /** /api/uploads 로 올린 사진 주소, 또는 샘플 사진(/assets/...) */
  image: z.string().regex(/^\/(api\/uploads|assets)\/[\w.-]+$/),
  filename: z.string().max(200),
});

/** 참여 기록 저장. 재도전 연결과 반응 요청 허용 여부는 서버가 정한다 */
export async function addAttempt(input: z.input<typeof attemptInput>): Promise<Submission> {
  const data = attemptInput.parse(input);
  const me = await currentUser();
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, me.id));
  if (!user) throw new Error("Unknown user");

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
      id: randomUUID(),
      userId: me.id,
      challengeId: data.challenge,
      title: challenges[data.challenge].short,
      note: data.note,
      visibility: data.privacy,
      youtube: data.youtube,
      request,
      imageUrl: data.image,
      filename: data.filename,
      parentId: parent?.id ?? null,
    })
    .returning();
  return toSubmission(row);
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
  const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const real: StudioRecord[] = rows.map(({ a, author }) => {
    const p = parents.find((x) => x.id === a.parentId);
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
  const samples = studioSampleRecords();
  const records: StudioRecord[] = [
    ...samples.map((s) => {
      const r: StudioRecord & { presetNote?: string } = { ...s };
      delete r.presetNote;
      return r;
    }),
    ...real,
  ];
  const ids = records.map((r) => r.sourceId ?? r.id);
  const sent = await db.select().from(reactions).where(inArray(reactions.attemptId, ids));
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
  let attemptId: string;
  if (id.startsWith("local:")) {
    attemptId = id.slice("local:".length);
    const [a] = await db.select({ request: attempts.request }).from(attempts).where(eq(attempts.id, attemptId));
    if (!a?.request) throw new Error("This moment was not sent to Soo");
  } else {
    if (!studioSampleIds.has(id)) throw new Error("Unknown record");
    attemptId = id;
  }
  await db
    .insert(reactions)
    .values({ attemptId, creatorId: creator.id, text: body })
    .onConflictDoUpdate({ target: reactions.attemptId, set: { text: body, createdAt: new Date() } });
}

/** 관리자 첫 화면: 투표 수·Circle 회원 수 (DB에서 센 것. 예시 기본값은 화면에서 더한다) */
export async function loadStudioStats(): Promise<StudioStats> {
  await requireCreator();
  const db = await getDb();
  const voteRows = await db.select({ optionId: votes.optionId }).from(votes);
  const memberRows = await db.select({ id: users.id }).from(users).where(eq(users.circle, true));
  const counts: Record<string, number> = {};
  for (const v of voteRows) counts[v.optionId] = (counts[v.optionId] ?? 0) + 1;
  return { votes: counts, members: memberRows.length };
}

/* ── 관리자: 도전 등록 (11/27) ── */

type StudioChallengeRow = typeof studioChallenges.$inferSelect;

const LEGACY_CATEGORY: Record<string, string> = { kitchen: "In the kitchen", outside: "A little outside", self: "Just for you" };

function toStudioChallenge(r: StudioChallengeRow): StudioChallenge {
  return {
    id: r.id,
    title: r.title,
    short: r.short,
    // 예전 저장분(kitchen·outside·self)은 이름으로 바꿔 보여 준다
    category: LEGACY_CATEGORY[r.category] ?? r.category,
    cover: r.cover,
    time: r.time,
    description: r.description,
    tiny: r.tiny,
    full: r.full,
    ingredients: r.ingredients,
    steps: r.steps,
    status: (["draft", "scheduled", "live"].includes(r.status) ? r.status : "draft") as ChallengeStatus,
    startsOn: r.startsOn,
    updatedAt: r.updatedAt.getTime(),
  };
}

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
  id: z.string().max(80).optional(),
  title: z.string().trim().max(120),
  short: z.string().trim().max(80),
  category: z.string().trim().min(1).max(40),
  cover: z.union([z.literal(""), z.string().regex(/^\/(api\/uploads|assets)\/[\w./-]+$/)]),
  time: z.string().trim().max(40),
  description: z.string().trim().max(600),
  tiny: z.string().trim().max(200),
  full: z.string().trim().max(200),
  ingredients: z
    .array(z.object({ name: z.string().trim().min(1).max(100), link: z.union([z.literal(""), z.string().url().max(500)]).optional() }))
    .max(20),
  steps: z.array(z.string().trim().min(1).max(300)).max(12),
  status: z.enum(["draft", "scheduled", "live"]),
  startsOn: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
});

/** 도전 저장 (새로 만들기·고치기). 공개·예약은 제목·사진·짧은 이름이 있어야 한다 */
export async function saveStudioChallenge(input: z.input<typeof challengeInput>): Promise<StudioChallenge> {
  await requireCreator();
  const data = challengeInput.parse(input);
  if (data.status !== "draft" && (!data.title || !data.short || !data.cover)) throw new Error("A photo, a title and a short name are needed to publish");
  if (data.status === "scheduled" && !data.startsOn) throw new Error("Pick a start date");
  if (data.id && challenges[data.id]) throw new Error("Starter challenges cannot be edited here");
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
    startsOn: data.status === "live" && !data.startsOn ? new Date().toISOString().slice(0, 10) : data.startsOn,
    updatedAt: new Date(),
  };
  const [row] = data.id
    ? await db.update(studioChallenges).set(values).where(eq(studioChallenges.id, data.id)).returning()
    : await db.insert(studioChallenges).values({ id: randomUUID(), ...values }).returning();
  if (!row) throw new Error("Challenge not found");
  return toStudioChallenge(row);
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
  const me = await currentUser();
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, me.id));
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
    ? await db.select({ img: attempts.imageUrl, ch: attempts.challengeId }).from(attempts).where(inArray(attempts.imageUrl, imgs))
    : [];
  const now = Date.now();
  const samples: ChatMessage[] = sampleMessages.map((m) => ({
    id: "sample-" + m.id,
    author: m.author,
    initial: m.initial,
    color: m.color,
    mine: false,
    circle: true,
    soo: !!m.soo,
    hearts: m.hearts ?? 0,
    tag: m.tag,
    text: m.text,
    image: m.image ?? "",
    createdAt: now - m.ago * 60_000,
  }));
  const real: ChatMessage[] = rows.map(({ m, name, circle }) => ({
    id: m.id,
    author: name,
    initial: name.slice(0, 1).toUpperCase(),
    color: "olive",
    mine: m.userId === me.id,
    circle,
    tag: tagged.find((t) => t.img === m.imageUrl)?.ch,
    text: m.text,
    image: m.imageUrl,
    createdAt: m.createdAt.getTime(),
  }));
  return [...samples, ...real].sort((a, b) => a.createdAt - b.createdAt);
}

const messageInput = z.object({
  channel: channelId,
  text: z.string().trim().min(1).max(500),
  /** 내 기록 사진을 같이 보낼 때 (내 기록에 있는 사진만) */
  image: z.string().max(200).optional(),
});

/** Circle 라운지에 쓰기. Circle 회원만 */
export async function sendMessage(input: z.input<typeof messageInput>): Promise<ChatMessage> {
  const data = messageInput.parse(input);
  const { me, db, user } = await requireMember();
  let image = "";
  let tag: string | undefined;
  if (data.image) {
    const [own] = await db
      .select({ id: attempts.id, ch: attempts.challengeId })
      .from(attempts)
      .where(and(eq(attempts.userId, me.id), eq(attempts.imageUrl, data.image)))
      .limit(1);
    if (own) {
      image = data.image;
      tag = own.ch;
    }
  }
  const [row] = await db
    .insert(messages)
    .values({ id: randomUUID(), challengeId: data.channel, userId: me.id, text: data.text, imageUrl: image })
    .returning();
  return {
    id: row.id,
    author: user.name,
    initial: user.name.slice(0, 1).toUpperCase(),
    color: "olive",
    mine: true,
    circle: user.circle,
    tag,
    text: row.text,
    image: row.imageUrl,
    createdAt: row.createdAt.getTime(),
  };
}
