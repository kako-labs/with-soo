import { mkdtempSync, rmSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDb, schema, type Db } from "../src/server/db";
import * as actions from "../src/server/actions";
import { koreanDate } from "../src/lib/challenge-catalog";
import { StudioChallengeRequest } from "../src/components/studio/studio-challenge-request";

const session = vi.hoisted(() => ({ id: "alice" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.id }) }) }));
const cache = globalThis as typeof globalThis & { __withSooDb?: Promise<Db> };
let directory: string;
let db: Db;

const challenge = { title: "Tea with Soo", short: "Tea time", category: "Just for you", cover: "/assets/table.jpg",
  time: "", description: "A quiet cup", tiny: "", full: "", ingredients: [{ name: "Tea" }], steps: ["Steep"],
  status: "live" as const, startsOn: "" };
const attempt = { challenge: "comfort", note: "My moment", privacy: "community" as const,
  youtube: false, request: true, image: "/assets/rice-1.jpg", filename: "rice.jpg" };

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), "with-soo-actions-"));
  vi.stubEnv("SQLITE_PATH", join(directory, "app.sqlite"));
  vi.stubEnv("DEMO_MODE", "true");
  cache.__withSooDb = undefined;
  db = await getDb();
  db.delete(schema.reactions).run();
  db.delete(schema.attempts).run();
  db.delete(schema.messages).run();
  db.update(schema.users).set({ circle: false }).run();
  session.id = "alice";
});
afterEach(() => {
  db.$client.close();
  cache.__withSooDb = undefined;
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

test("custom publish → join → photo → Inbox → reply → fan state, preserving archived history", async () => {
  const created = await actions.saveStudioChallenge(challenge);
  expect((await actions.loadState()).challenges[0].id).toBe(created.id);
  await actions.joinCircle();
  const saved = await actions.addAttempt({ ...attempt, challenge: created.id });
  expect(saved).toMatchObject({ challenge: created.id, title: "Tea time", request: true });
  expect((await actions.loadCreatorQueue()).records).toContainEqual(expect.objectContaining({ id: `local:${saved.id}`, challenge: created.id }));
  await actions.sendReply(`local:${saved.id}`, "Your quiet moment matters.");
  expect((await actions.loadState()).creatorReplies[`local:${saved.id}`]).toBe("Your quiet moment matters.");
  await actions.deleteStudioChallenge(created.id);
  expect((await actions.loadState()).submissions[0].title).toBe("Tea time");
  expect((await actions.loadStudioStats()).photosChallengeTitles[created.id]).toBe("Tea time");
  await expect(actions.addAttempt({ ...attempt, challenge: created.id })).rejects.toThrow(/available/i);
});

test("an unchanged challenge creation resolves to one public row across concurrent calls and database reopen", async () => {
  const request = { ...challenge, requestId: randomUUID() };
  const [created, replay] = await Promise.all([
    actions.saveStudioChallenge(request), actions.saveStudioChallenge(request),
  ]);
  expect(replay).toEqual(created);
  expect(db.select().from(schema.studioChallenges).all()).toHaveLength(1);

  db.$client.close();
  cache.__withSooDb = undefined;
  db = await getDb();
  expect(await actions.saveStudioChallenge(request)).toEqual(created);
  expect((await actions.loadState()).challenges.filter((row) => row.title === challenge.title).map((row) => row.id)).toEqual([created.id]);

  const newDraft = await actions.saveStudioChallenge({ ...request, requestId: randomUUID() });
  expect(newDraft.id).not.toBe(created.id);
  expect(db.select().from(schema.studioChallenges).all()).toHaveLength(2);
});

test("a delayed creation replay preserves explicit edits and starter challenges stay read-only", async () => {
  const request = { ...challenge, status: "draft" as const, requestId: randomUUID() };
  const created = await actions.saveStudioChallenge(request);
  const edited = await actions.saveStudioChallenge({ ...challenge, id: created.id, title: "Evening tea" });
  expect(edited).toMatchObject({ id: created.id, title: "Evening tea", status: "live" });
  expect(await actions.saveStudioChallenge(request)).toEqual(edited);
  await expect(actions.saveStudioChallenge({ ...challenge, id: randomUUID() })).rejects.toThrow(/not found/i);
  await expect(actions.saveStudioChallenge({ ...challenge, id: "comfort" })).rejects.toThrow(/starter/i);
  expect(db.select().from(schema.studioChallenges).all()).toHaveLength(1);
});

test("an editor retries its unchanged creation and a new editor creates a separate challenge", async () => {
  const request = new StudioChallengeRequest();
  const remember = () => {};
  await expect(request.save(challenge, async (input) => {
    await actions.saveStudioChallenge(input);
    throw new Error("Response lost");
  }, remember)).rejects.toThrow("Response lost");
  const [created] = db.select().from(schema.studioChallenges).all();

  const retry = await request.save(challenge, actions.saveStudioChallenge, remember);
  expect(retry.id).toBe(created.id);
  expect(db.select().from(schema.studioChallenges).all()).toHaveLength(1);

  const newDraft = await new StudioChallengeRequest().save(challenge, actions.saveStudioChallenge, remember);
  expect(newDraft.id).not.toBe(created.id);
  expect(db.select().from(schema.studioChallenges).all()).toHaveLength(2);
});

test("the editor recovers a lost creation response and retains changed inputs if its follow-up edit fails", async () => {
  const request = new StudioChallengeRequest();
  let editorId: string | undefined;
  const remember = (saved: { id: string }) => { editorId = saved.id; };
  await expect(request.save(challenge, async (input) => {
    await actions.saveStudioChallenge(input);
    throw new Error("Response lost");
  }, remember)).rejects.toThrow("Response lost");
  const [created] = db.select().from(schema.studioChallenges).all();
  expect(editorId).toBeUndefined();

  const changed = { ...challenge, status: "draft" as const, title: "Tea for tomorrow" };
  await expect(request.save(changed, async (input) => {
    if (input.id) throw new Error("Edit failed");
    return actions.saveStudioChallenge(input);
  }, remember)).rejects.toThrow("Edit failed");
  expect(editorId).toBe(created.id);
  const saved = await request.save({ ...changed, id: editorId }, actions.saveStudioChallenge, remember);
  expect(saved).toMatchObject({ id: created.id, title: "Tea for tomorrow", status: "draft" });
  expect(db.select().from(schema.studioChallenges).all()).toHaveLength(1);
});

test.each([
  ["constructor", "constructor", "self"],
  ["__proto__", "__proto__", "self"],
  ["toString", "toString", "self"],
  ["Making something", "Making something", "self"],
  ["kitchen", "In the kitchen", "kitchen"],
  ["outside", "A little outside", "outside"],
  ["self", "Just for you", "self"],
])("round-trips category %s through both catalogs", async (category, label, group) => {
  const created = await actions.saveStudioChallenge({ ...challenge, category });
  expect(created.category).toBe(label);
  expect((await actions.loadStudioChallenges()).find((row) => row.id === created.id)?.category).toBe(label);
  expect((await actions.loadState()).challenges.find((row) => row.id === created.id)).toMatchObject({
    categoryLabel: label, category: group,
  });
});

test("rejects hidden, future and invalid-calendar challenges even through direct actions", async () => {
  const draft = await actions.saveStudioChallenge({ ...challenge, status: "draft" });
  const future = await actions.saveStudioChallenge({ ...challenge, status: "scheduled", startsOn: "9999-01-01" });
  const due = await actions.saveStudioChallenge({ ...challenge, status: "scheduled", startsOn: koreanDate() });
  const catalog = (await actions.loadState()).challenges.map((c) => c.id);
  expect(catalog).not.toContain(draft.id);
  expect(catalog).not.toContain(future.id);
  expect(catalog).toContain(due.id);
  for (const id of [draft.id, future.id, "missing"]) {
    await expect(actions.addAttempt({ ...attempt, challenge: id })).rejects.toThrow(/available/i);
  }
  await expect(actions.saveStudioChallenge({ ...challenge, status: "scheduled", startsOn: "2026-02-31" })).rejects.toThrow();
});

test("public posts and likes cross fan sessions without exposing private posts or replies", async () => {
  await actions.joinCircle();
  const shared = await actions.addAttempt(attempt);
  const hidden = await actions.addAttempt({ ...attempt, privacy: "private", note: "Private note" });
  await actions.sendReply(`local:${hidden.id}`, "Private reply");
  session.id = "bob";
  const other = await actions.loadState();
  expect(other.submissions).toEqual([]);
  expect(other.community.some((p) => p.id === hidden.id)).toBe(false);
  expect(other.creatorReplies[`local:${hidden.id}`]).toBeUndefined();
  expect(other.community.find((p) => p.id === shared.id)).toMatchObject({ userId: "alice", mine: false, likes: 0, sample: false });
  await expect(actions.toggleLike(hidden.id)).rejects.toThrow(/public/i);
  await expect(actions.toggleLike("missing-post")).rejects.toThrow();
  expect(await actions.toggleLike(shared.id)).toBe(true);
  expect((await actions.loadState()).community.find((p) => p.id === shared.id)?.likes).toBe(1);
  session.id = "alice";
  expect((await actions.loadState()).community.find((p) => p.id === shared.id)).toMatchObject({ mine: true, likes: 1 });
});

test("server enforces member reply requests and Lounge membership/attachment ownership", async () => {
  await actions.loadState();
  const saved = await actions.addAttempt(attempt);
  expect(saved.request).toBe(false);
  await expect(actions.sendReply(`local:${saved.id}`, "No request")).rejects.toThrow();
  await expect(actions.sendMessage({ channel: "lounge", text: "Hello" })).rejects.toThrow(/members/i);
  await expect(actions.castVote("walk")).rejects.toThrow(/members/i);
  await actions.joinCircle();
  const message = await actions.sendMessage({ channel: "lounge", text: "Hello", image: saved.image });
  session.id = "bob";
  await actions.joinCircle();
  await expect(actions.sendMessage({ channel: "lounge", text: "Borrowed photo", image: saved.image })).rejects.toThrow(/own/i);
  expect(await actions.toggleMessageHeart(message.id)).toBe(true);
  expect((await actions.loadChannel("lounge")).find((m) => m.id === message.id)).toMatchObject({ hearts: 1, hearted: true });
  expect(await actions.toggleMessageHeart("sample-s1")).toBe(true);
  expect((await actions.loadChannel("lounge")).find((m) => m.id === "sample-s1")?.hearted).toBe(true);
  await expect(actions.toggleMessageHeart("missing-message")).rejects.toThrow();
  db.$client.close();
  cache.__withSooDb = undefined;
  db = await getDb();
  expect((await actions.loadChannel("lounge")).find((m) => m.id === message.id)).toMatchObject({ hearts: 1, hearted: true });
  session.id = "alice";
  expect((await actions.loadChannel("lounge")).find((m) => m.id === message.id)).toMatchObject({ hearts: 1, hearted: false });
});

test("retry links, votes and public likes survive reopening the database", async () => {
  await actions.joinCircle();
  const first = await actions.addAttempt(attempt);
  const second = await actions.addAttempt(attempt);
  expect(second.parentId).toBe(first.id);
  await actions.toggleLike(first.id);
  await actions.castVote("walk");
  db.$client.close();
  cache.__withSooDb = undefined;
  db = await getDb();
  const state = await actions.loadState();
  expect(state.vote).toBe("walk");
  expect(state.likes).toContain(first.id);
  expect(state.submissions.find((s) => s.id === second.id)?.parentId).toBe(first.id);
  expect((await actions.loadStudioStats()).votes).toEqual({ walk: 1 });
});

test("stats count stored records only and group daily photos using Korean dates", async () => {
  await actions.joinCircle();
  const first = await actions.addAttempt(attempt);
  await actions.addAttempt({ ...attempt, challenge: "walk", privacy: "private" });
  const date = new Date(`${koreanDate()}T00:01:00+09:00`);
  db.update(schema.attempts).set({ createdAt: date }).where(eq(schema.attempts.id, first.id)).run();
  const stats = await actions.loadStudioStats();
  expect(stats).toMatchObject({ members: 1, photos: 2, photosByChallenge: { comfort: 1, walk: 1 }, votes: {} });
  expect(stats.dailyPhotos).toHaveLength(7);
  expect(stats.dailyPhotos.at(-1)).toEqual({ date: koreanDate(), count: 2 });
});

test("production mode stays closed until real authentication is connected", async () => {
  const request = { ...challenge, requestId: randomUUID() };
  await actions.saveStudioChallenge(request);
  vi.stubEnv("DEMO_MODE", "false");
  await expect(actions.loadState()).rejects.toThrow(/Login/);
  await expect(actions.saveStudioChallenge(challenge)).rejects.toThrow(/Login/);
  await expect(actions.saveStudioChallenge(request)).rejects.toThrow(/Login/);
});

test("a requested retry never shares an earlier private, unrequested photo or note", async () => {
  await actions.joinCircle();
  const first = await actions.addAttempt({ ...attempt, request: false, privacy: "private", image: "/assets/table.jpg", note: "Only for me" });
  const retry = await actions.addAttempt({ ...attempt, request: true, note: "This one is for Soo" });
  expect(retry.parentId).toBe(first.id);
  const card = (await actions.loadCreatorQueue()).records.find((r) => r.id === `local:${retry.id}`);
  expect(card).toMatchObject({ firstImage: "", firstNote: "", changed: false });
  expect(card?.firstDay).toBeUndefined();
  expect(JSON.stringify(card)).not.toContain("Only for me");
});

test("a personal fan snapshot never includes replies to unrelated private fixtures", async () => {
  await actions.sendReply("elaine", "This note is just for Elaine");
  expect((await actions.loadState()).creatorReplies).toEqual({});
  session.id = "bob";
  expect((await actions.loadState()).creatorReplies).toEqual({});
});

test("replaying an acknowledged or concurrent draft creates one photo and one message, scoped to its owner", async () => {
  await actions.joinCircle();
  const photoRequest = { ...attempt, requestId: randomUUID() };
  const [first, replay] = await Promise.all([actions.addAttempt(photoRequest), actions.addAttempt(photoRequest)]);
  expect(first).toEqual(replay);
  expect(db.select().from(schema.attempts).all()).toHaveLength(1);
  const messageRequest = { channel: "lounge", text: "Same unchanged draft", requestId: randomUUID() };
  const [message, messageReplay] = await Promise.all([actions.sendMessage(messageRequest), actions.sendMessage(messageRequest)]);
  expect(message).toEqual(messageReplay);
  expect(db.select().from(schema.messages).all()).toHaveLength(1);
  db.$client.close(); cache.__withSooDb = undefined; db = await getDb();
  expect(await actions.addAttempt(photoRequest)).toEqual(first);
  expect(await actions.sendMessage(messageRequest)).toEqual(message);
  await actions.addAttempt({ ...attempt, requestId: randomUUID() });
  expect(db.select().from(schema.attempts).all()).toHaveLength(2);
  session.id = "bob";
  await actions.joinCircle();
  await expect(actions.addAttempt(photoRequest)).rejects.toThrow(/request/i);
  await expect(actions.sendMessage(messageRequest)).rejects.toThrow(/request/i);
});
