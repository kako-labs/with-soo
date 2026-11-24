"use server";

// 화면이 부르는 서버 함수 모음. 누가 부르는지는 늘 auth.ts에서 확인한다
// (서버 함수는 화면 밖에서도 POST로 부를 수 있으므로).
import { randomUUID } from "node:crypto";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/server/db";
import { currentUser, requireCreator } from "@/server/auth";
import { challenges } from "@/lib/mock/challenges";
import { studioSamples } from "@/lib/mock/community";
import { voteOptions } from "@/lib/mock/circle";
import { REACTIONS_PER_MONTH } from "@/lib/records";
import type { PreviewState, StudioRecord, Submission } from "@/lib/types";

const { users, attempts, reactions, likes, votes } = schema;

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

const monthStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
};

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

  // 반응 요청: Circle이고 이번 달 2번 미만일 때만
  let request = false;
  if (data.request && user.circle) {
    const used = await db
      .select({ id: attempts.id })
      .from(attempts)
      .where(and(eq(attempts.userId, me.id), eq(attempts.request, true), gte(attempts.createdAt, monthStart())));
    request = used.length < REACTIONS_PER_MONTH;
  }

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
    };
  });
  const records = [...studioSamples.filter((s) => s.request), ...real];
  const ids = records.map((r) => r.sourceId ?? r.id);
  const sent = await db.select().from(reactions).where(inArray(reactions.attemptId, ids));
  const replies = Object.fromEntries(
    sent.map((r) => [studioSamples.some((s) => s.id === r.attemptId) ? r.attemptId : "local:" + r.attemptId, r.text]),
  );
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
    if (!a?.request) throw new Error("This moment did not ask for a reaction");
  } else {
    if (!studioSamples.some((s) => s.id === id && s.request)) throw new Error("Unknown record");
    attemptId = id;
  }
  await db
    .insert(reactions)
    .values({ attemptId, creatorId: creator.id, text: body })
    .onConflictDoUpdate({ target: reactions.attemptId, set: { text: body, createdAt: new Date() } });
}
