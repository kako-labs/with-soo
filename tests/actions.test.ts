import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { schema } from "../src/server/db";
import type { Viewer } from "../src/server/auth";
import { koreanDate } from "../src/lib/challenge-catalog";
import { StudioChallengeRequest } from "../src/components/studio/studio-challenge-request";
import { startTestDb } from "./helpers/db";

const session = vi.hoisted(() => ({ id: "alice" as string | null, viewers: {} as Record<string, Viewer> }));
vi.mock("../src/server/auth", async (original) => {
  const real = await original<typeof import("../src/server/auth")>();
  const viewer = () => (session.id ? session.viewers[session.id] ?? null : null);
  return {
    ...real,
    getViewer: async () => viewer(),
    currentUser: async () => {
      const v = viewer();
      if (!v) throw new real.NotSignedInError();
      return v;
    },
    requireCreator: async () => {
      const v = viewer();
      if (!v) throw new real.NotSignedInError();
      if (v.role !== "creator") throw new real.ForbiddenError();
      return v;
    },
  };
});

const actions = await import("../src/server/actions");
const { users, attempts, challenges: challengeTable, messages, subscriptions, sandboxes, votes } = schema;

const real = (id: string, role: "fan" | "creator" = "fan"): Viewer => ({ id, name: id, role, kind: "real", sandboxId: null });
session.viewers = { alice: real("alice"), bob: real("bob"), soo: real("soo", "creator"),
  guestSoo: { id: "g-soo", name: "Soo (demo)", role: "creator", kind: "guest", sandboxId: "sb" } };

const challenge = { title: "Tea with Soo", short: "Tea time", category: "Just for you", cover: "/assets/table.jpg",
  time: "", description: "A quiet cup", tiny: "", full: "", ingredients: [{ name: "Tea" }], steps: ["Steep"],
  status: "live" as const, startsOn: "" };
const attempt = { challenge: "comfort", note: "My moment", privacy: "community" as const,
  youtube: false, request: true, image: "/assets/rice-1.jpg", filename: "rice.jpg" };

let harness: Awaited<ReturnType<typeof startTestDb>>;
const db = () => harness.db;
const as = (id: string | null) => { session.id = id; };
const join = async (userId: string) => {
  await db().insert(subscriptions).values({ id: "sub-" + userId, userId, planId: "circle-monthly", provider: "demo",
    status: "active", currentPeriodEnd: new Date(Date.now() + 86_400_000) }).onConflictDoNothing();
};
const myChallenges = async () => db().select().from(challengeTable).where(eq(challengeTable.creatorId, "soo"));

beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(async () => {
  await harness.reset();
  await db().insert(sandboxes).values({ id: "sb", expiresAt: new Date(Date.now() + 86_400_000) });
  await db().insert(users).values([
    { id: "alice", kind: "real", role: "fan", name: "alice", identityId: "i-alice" },
    { id: "bob", kind: "real", role: "fan", name: "bob", identityId: "i-bob" },
    { id: "soo", kind: "real", role: "creator", name: "soo", identityId: "i-soo" },
    { id: "g-soo", kind: "guest", role: "creator", name: "Soo (demo)", sandboxId: "sb" },
  ]);
  as("alice");
});

test("custom publish → photo → Inbox → reply → fan state, preserving archived history", async () => {
  as("soo");
  const created = await actions.saveStudioChallenge(challenge);
  as("alice");
  expect((await actions.loadState())!.challenges[0].id).toBe(created.id);
  await join("alice");
  const saved = await actions.addAttempt({ ...attempt, challenge: created.id });
  expect(saved).toMatchObject({ challenge: created.id, title: "Tea time", request: true });
  as("soo");
  expect((await actions.loadCreatorQueue()).records).toContainEqual(expect.objectContaining({ id: `local:${saved.id}`, challenge: created.id }));
  await actions.sendReply(`local:${saved.id}`, "Your quiet moment matters.");
  as("alice");
  expect((await actions.loadState())!.creatorReplies[`local:${saved.id}`]).toBe("Your quiet moment matters.");
  as("soo");
  await actions.deleteStudioChallenge(created.id);
  expect((await actions.loadStudioStats()).photosChallengeTitles[created.id]).toBe("Tea time");
  as("alice");
  expect((await actions.loadState())!.submissions[0].title).toBe("Tea time");
  await expect(actions.addAttempt({ ...attempt, challenge: created.id })).rejects.toThrow(/available/i);
});

test("an unchanged challenge creation resolves to one row across concurrent calls", async () => {
  as("soo");
  const request = { ...challenge, requestId: randomUUID() };
  const [created, replay] = await Promise.all([actions.saveStudioChallenge(request), actions.saveStudioChallenge(request)]);
  expect(replay).toEqual(created);
  expect(await actions.saveStudioChallenge(request)).toEqual(created);
  expect(await myChallenges()).toHaveLength(1);
  const newDraft = await actions.saveStudioChallenge({ ...request, requestId: randomUUID() });
  expect(newDraft.id).not.toBe(created.id);
  expect(await myChallenges()).toHaveLength(2);
});

test("a delayed creation replay preserves explicit edits and starter challenges stay read-only", async () => {
  as("soo");
  const request = { ...challenge, status: "draft" as const, requestId: randomUUID() };
  const created = await actions.saveStudioChallenge(request);
  const edited = await actions.saveStudioChallenge({ ...challenge, id: created.id, title: "Evening tea" });
  expect(edited).toMatchObject({ id: created.id, title: "Evening tea", status: "live" });
  expect(await actions.saveStudioChallenge(request)).toEqual(edited);
  await expect(actions.saveStudioChallenge({ ...challenge, id: randomUUID() })).rejects.toThrow(/not found/i);
  await expect(actions.saveStudioChallenge({ ...challenge, id: "comfort" })).rejects.toThrow(/starter/i);
  expect(await myChallenges()).toHaveLength(1);
});

test("starter challenges cannot be edited or deleted", async () => {
  as("soo");
  await expect(actions.saveStudioChallenge({ ...challenge, id: "walk" })).rejects.toThrow(/starter/i);
  await expect(actions.deleteStudioChallenge("walk")).rejects.toThrow(/starter/i);
  const [walk] = await db().select().from(challengeTable).where(eq(challengeTable.id, "walk"));
  expect(walk.deletedAt).toBeNull();
});

test("a demo Soo cannot edit or delete a real creator's challenge", async () => {
  as("soo");
  const created = await actions.saveStudioChallenge(challenge);
  as("guestSoo");
  await expect(actions.saveStudioChallenge({ ...challenge, id: created.id, title: "Hijacked" })).rejects.toThrow(/not found/i);
  await expect(actions.deleteStudioChallenge(created.id)).rejects.toThrow(/not found/i);
  expect((await db().select().from(challengeTable).where(and(eq(challengeTable.id, created.id), isNull(challengeTable.deletedAt))))[0].title).toBe("Tea with Soo");
});

test("an editor retries its unchanged creation and a new editor creates a separate challenge", async () => {
  as("soo");
  const request = new StudioChallengeRequest();
  const remember = () => {};
  await expect(request.save(challenge, async (input) => {
    await actions.saveStudioChallenge(input);
    throw new Error("Response lost");
  }, remember)).rejects.toThrow("Response lost");
  const [created] = await myChallenges();
  const retry = await request.save(challenge, actions.saveStudioChallenge, remember);
  expect(retry.id).toBe(created.id);
  expect(await myChallenges()).toHaveLength(1);
  const newDraft = await new StudioChallengeRequest().save(challenge, actions.saveStudioChallenge, remember);
  expect(newDraft.id).not.toBe(created.id);
  expect(await myChallenges()).toHaveLength(2);
});

test("the editor recovers a lost creation response and retains changed inputs if its follow-up edit fails", async () => {
  as("soo");
  const request = new StudioChallengeRequest();
  let editorId: string | undefined;
  const remember = (saved: { id: string }) => { editorId = saved.id; };
  await expect(request.save(challenge, async (input) => {
    await actions.saveStudioChallenge(input);
    throw new Error("Response lost");
  }, remember)).rejects.toThrow("Response lost");
  const [created] = await myChallenges();
  expect(editorId).toBeUndefined();
  const changed = { ...challenge, status: "draft" as const, title: "Tea for tomorrow" };
  await expect(request.save(changed, async (input) => {
    if (input.id) throw new Error("Edit failed");
    return actions.saveStudioChallenge(input);
  }, remember)).rejects.toThrow("Edit failed");
  expect(editorId).toBe(created.id);
  const saved = await request.save({ ...changed, id: editorId }, actions.saveStudioChallenge, remember);
  expect(saved).toMatchObject({ id: created.id, title: "Tea for tomorrow", status: "draft" });
  expect(await myChallenges()).toHaveLength(1);
});

test.each([
  ["constructor", "constructor", "self"],
  ["__proto__", "__proto__", "self"],
  ["Making something", "Making something", "self"],
  ["kitchen", "In the kitchen", "kitchen"],
  ["outside", "A little outside", "outside"],
  ["self", "Just for you", "self"],
])("round-trips category %s through both catalogs", async (category, label, group) => {
  as("soo");
  const created = await actions.saveStudioChallenge({ ...challenge, category });
  expect(created.category).toBe(label);
  expect((await actions.loadStudioChallenges()).find((row) => row.id === created.id)?.category).toBe(label);
  expect((await actions.loadState())!.challenges.find((row) => row.id === created.id)).toMatchObject({ categoryLabel: label, category: group });
});

test("rejects hidden, future and invalid-calendar challenges even through direct actions", async () => {
  as("soo");
  const draft = await actions.saveStudioChallenge({ ...challenge, status: "draft" });
  const future = await actions.saveStudioChallenge({ ...challenge, status: "scheduled", startsOn: "9999-01-01" });
  const due = await actions.saveStudioChallenge({ ...challenge, status: "scheduled", startsOn: koreanDate() });
  await expect(actions.saveStudioChallenge({ ...challenge, status: "scheduled", startsOn: "2026-02-31" })).rejects.toThrow();
  as("alice");
  const catalog = (await actions.loadState())!.challenges.map((c) => c.id);
  expect(catalog).not.toContain(draft.id);
  expect(catalog).not.toContain(future.id);
  expect(catalog).toContain(due.id);
  for (const id of [draft.id, future.id, "missing"]) {
    await expect(actions.addAttempt({ ...attempt, challenge: id })).rejects.toThrow(/available/i);
  }
});

test("public posts and likes cross fan sessions without exposing private posts or replies", async () => {
  await join("alice");
  const shared = await actions.addAttempt(attempt);
  const hidden = await actions.addAttempt({ ...attempt, privacy: "private", note: "Private note" });
  as("soo");
  await actions.sendReply(`local:${hidden.id}`, "Private reply");
  as("bob");
  const other = (await actions.loadState())!;
  expect(other.submissions).toEqual([]);
  expect(other.community.some((p) => p.id === hidden.id)).toBe(false);
  expect(other.creatorReplies[`local:${hidden.id}`]).toBeUndefined();
  expect(other.community.find((p) => p.id === shared.id)).toMatchObject({ userId: "alice", mine: false, likes: 0, sample: false });
  await expect(actions.toggleLike(hidden.id)).rejects.toThrow(/public/i);
  await expect(actions.toggleLike("missing-post")).rejects.toThrow();
  expect(await actions.toggleLike(shared.id)).toBe(true);
  expect((await actions.loadState())!.community.find((p) => p.id === shared.id)?.likes).toBe(1);
  as("alice");
  expect((await actions.loadState())!.community.find((p) => p.id === shared.id)).toMatchObject({ mine: true, likes: 1 });
});

test("server enforces member reply requests and Lounge membership/attachment ownership", async () => {
  const saved = await actions.addAttempt(attempt);
  expect(saved.request).toBe(false);
  as("soo");
  await expect(actions.sendReply(`local:${saved.id}`, "No request")).rejects.toThrow();
  as("alice");
  await expect(actions.sendMessage({ channel: "lounge", text: "Hello" })).rejects.toThrow(/members/i);
  await expect(actions.castVote("walk")).rejects.toThrow(/members/i);
  await join("alice");
  const message = await actions.sendMessage({ channel: "lounge", text: "Hello", image: saved.image });
  expect(message.tag).toBe("comfort");
  as("bob");
  await join("bob");
  await expect(actions.sendMessage({ channel: "lounge", text: "Borrowed photo", image: saved.image })).rejects.toThrow(/own/i);
  expect(await actions.toggleMessageHeart(message.id)).toBe(true);
  expect((await actions.loadChannel("lounge")).find((m) => m.id === message.id)).toMatchObject({ hearts: 1, hearted: true });
  expect(await actions.toggleMessageHeart("msg-s1")).toBe(true);
  expect((await actions.loadChannel("lounge")).find((m) => m.id === "msg-s1")).toMatchObject({ hearted: true, hearts: 42 });
  await expect(actions.toggleMessageHeart("missing-message")).rejects.toThrow();
  as("alice");
  expect((await actions.loadChannel("lounge")).find((m) => m.id === message.id)).toMatchObject({ hearts: 1, hearted: false });
});

test("retry links, votes and public likes are stored", async () => {
  await join("alice");
  const first = await actions.addAttempt(attempt);
  const second = await actions.addAttempt(attempt);
  expect(second.parentId).toBe(first.id);
  await actions.toggleLike(first.id);
  await actions.castVote("walk");
  const state = (await actions.loadState())!;
  expect(state.vote).toBe("walk");
  expect(state.likes).toContain(first.id);
  expect(state.submissions.find((s) => s.id === second.id)?.parentId).toBe(first.id);
  as("soo");
  expect((await actions.loadStudioStats()).votes).toEqual({ walk: 1 });
});

test("castVote changes the vote within the open poll", async () => {
  await join("alice");
  await actions.castVote("walk");
  await actions.castVote("note");
  expect((await actions.loadState())!.vote).toBe("note");
  expect(await db().select().from(votes).where(eq(votes.userId, "alice"))).toHaveLength(1);
  await expect(actions.castVote("swim")).rejects.toThrow();
});

test("stats count real records only and group daily photos using Korean dates", async () => {
  await join("alice");
  const first = await actions.addAttempt(attempt);
  await actions.addAttempt({ ...attempt, challenge: "walk", privacy: "private" });
  await db().update(attempts).set({ createdAt: new Date(`${koreanDate()}T00:01:00+09:00`) }).where(eq(attempts.id, first.id));
  as("soo");
  const stats = await actions.loadStudioStats();
  expect(stats).toMatchObject({ members: 1, photos: 2, photosByChallenge: { comfort: 1, walk: 1 }, votes: {} });
  expect(stats.dailyPhotos).toHaveLength(7);
  expect(stats.dailyPhotos.at(-1)).toEqual({ date: koreanDate(), count: 2 });
});

test("signed-out callers are refused everywhere", async () => {
  as(null);
  // The first load of a signed-out visitor is not an error (it would flood logs and Sentry).
  expect(await actions.loadState())!.toBeNull();
  await expect(actions.addAttempt(attempt)).rejects.toThrow("Not signed in");
  await expect(actions.saveStudioChallenge(challenge)).rejects.toThrow("Not signed in");
  as("alice");
  await expect(actions.saveStudioChallenge(challenge)).rejects.toThrow(/creator/i);
});

test("a requested retry never shares an earlier private, unrequested photo or note", async () => {
  await join("alice");
  const first = await actions.addAttempt({ ...attempt, request: false, privacy: "private", image: "/assets/table.jpg", note: "Only for me" });
  const retry = await actions.addAttempt({ ...attempt, request: true, note: "This one is for Soo" });
  expect(retry.parentId).toBe(first.id);
  as("soo");
  const card = (await actions.loadCreatorQueue()).records.find((r) => r.id === `local:${retry.id}`);
  expect(card).toMatchObject({ firstImage: "", firstNote: "", changed: false });
  expect(card?.firstDay).toBeUndefined();
  expect(JSON.stringify(card)).not.toContain("Only for me");
});

test("a personal fan snapshot never includes replies to unrelated private samples", async () => {
  as("soo");
  await actions.sendReply("local:st-elaine", "This note is just for Elaine");
  as("alice");
  expect((await actions.loadState())!.creatorReplies).toEqual({});
  as("bob");
  expect((await actions.loadState())!.creatorReplies).toEqual({});
});

test("a demo Soo cannot reply to a real fan's attempt", async () => {
  await join("alice");
  const sent = await actions.addAttempt(attempt);
  as("guestSoo");
  await expect(actions.sendReply(`local:${sent.id}`, "Hello from the demo")).rejects.toThrow(/unknown/i);
  expect((await actions.loadCreatorQueue()).records.map((r) => r.id)).not.toContain(`local:${sent.id}`);
});

test("addAttempt rejects an upload owned by another user", async () => {
  await expect(actions.addAttempt({ ...attempt, image: `/api/uploads/u/bob/${randomUUID()}.jpg` })).rejects.toThrow(/photo/i);
  const own = `/api/uploads/u/alice/${randomUUID()}.jpg`;
  const saved = await actions.addAttempt({ ...attempt, image: own });
  expect(saved.image).toBe(own);
  const [row] = await db().select().from(attempts).where(eq(attempts.id, saved.id));
  expect(row.imageKey).toBe(own.slice("/api/uploads/".length));
});

test("replaying an acknowledged or concurrent draft creates one photo and one message, scoped to its owner", async () => {
  await join("alice");
  const photoRequest = { ...attempt, requestId: randomUUID() };
  const [first, replay] = await Promise.all([actions.addAttempt(photoRequest), actions.addAttempt(photoRequest)]);
  expect(first).toEqual(replay);
  expect(await db().select().from(attempts).where(eq(attempts.userId, "alice"))).toHaveLength(1);
  const messageRequest = { channel: "lounge", text: "Same unchanged draft", requestId: randomUUID() };
  const [message, messageReplay] = await Promise.all([actions.sendMessage(messageRequest), actions.sendMessage(messageRequest)]);
  expect(message).toEqual(messageReplay);
  expect(await db().select().from(messages).where(eq(messages.userId, "alice"))).toHaveLength(1);
  expect(await actions.addAttempt(photoRequest)).toEqual(first);
  expect(await actions.sendMessage(messageRequest)).toEqual(message);
  as("bob");
  await join("bob");
  await expect(actions.addAttempt(photoRequest)).rejects.toThrow(/request/i);
  await expect(actions.sendMessage(messageRequest)).rejects.toThrow(/request/i);
});
