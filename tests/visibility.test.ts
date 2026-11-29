import { afterAll, beforeAll, expect, test } from "vitest";
import { schema } from "../src/server/db";
import type { Viewer } from "../src/server/auth";
import { channelFor, creatorQueueFor, loadStateFor, studioStatsFor } from "../src/server/reads";
import { activeChallenges } from "../src/server/catalog";
import { startTestDb } from "./helpers/db";

let harness: Awaited<ReturnType<typeof startTestDb>>;
const later = () => new Date(Date.now() + 3_600_000);
const guest = (sandboxId: string, role: "fan" | "creator"): Viewer =>
  ({ id: `${sandboxId}-${role}`, name: role, role, kind: "guest", sandboxId });
const A = guest("A", "fan"), A_SOO = guest("A", "creator"), B = guest("B", "fan"), B_SOO = guest("B", "creator");
const REAL: Viewer = { id: "real-fan", name: "Real", role: "fan", kind: "real", sandboxId: null };
const REAL_SOO: Viewer = { id: "real-soo", name: "Soo", role: "creator", kind: "real", sandboxId: null };

beforeAll(async () => {
  harness = await startTestDb();
  const { db } = harness;
  const s = schema;
  await db.insert(s.sandboxes).values([{ id: "A", expiresAt: later() }, { id: "B", expiresAt: later() }]);
  await db.insert(s.users).values([
    { id: A.id, kind: "guest", role: "fan", name: "Guest A", sandboxId: "A" },
    { id: A_SOO.id, kind: "guest", role: "creator", name: "Soo A", sandboxId: "A" },
    { id: B.id, kind: "guest", role: "fan", name: "Guest B", sandboxId: "B" },
    { id: B_SOO.id, kind: "guest", role: "creator", name: "Soo B", sandboxId: "B" },
    { id: REAL.id, kind: "real", role: "fan", name: "Real", identityId: "i-1" },
    { id: REAL_SOO.id, kind: "real", role: "creator", name: "Soo", identityId: "i-2" },
  ]);
  await db.insert(s.subscriptions).values([
    { id: "sub-B", userId: B.id, planId: "circle-monthly", provider: "demo", status: "active", currentPeriodEnd: later() },
    { id: "sub-R", userId: REAL.id, planId: "circle-monthly", provider: "stripe", status: "active", currentPeriodEnd: later() },
  ]);
  await db.insert(s.challenges).values({ id: "b-tea", creatorId: B_SOO.id, title: "Tea", short: "Tea", status: "live" });
  await db.insert(s.attempts).values([
    { id: "b-photo", userId: B.id, challengeId: "comfort", title: "Bowl", visibility: "community", sentToCreator: true, imageUrl: "/assets/rice-1.jpg" },
    { id: "a-photo", userId: A.id, challengeId: "walk", title: "Walk", visibility: "private", imageUrl: "/assets/walk.jpg" },
    { id: "r-photo", userId: REAL.id, challengeId: "note", title: "Note", visibility: "community", sentToCreator: true, imageUrl: "/assets/table.jpg" },
  ]);
  await db.insert(s.likes).values([{ userId: B.id, attemptId: "w2231521" }, { userId: REAL.id, attemptId: "w2231521" }]);
  await db.insert(s.votes).values([{ pollId: "next-1", userId: B.id, optionId: "walk" }, { pollId: "next-1", userId: REAL.id, optionId: "note" }]);
  await db.insert(s.messages).values({ id: "b-msg", channel: "lounge", userId: B.id, text: "From B" });
  await db.insert(s.messageHearts).values({ userId: B.id, messageId: "msg-s1" });
  await db.insert(s.reactions).values([
    { id: "b-note", attemptId: "st-helen", creatorId: B_SOO.id, text: "B's note" },
    { id: "a-note", attemptId: "maya", creatorId: A_SOO.id, text: "A's note" },
  ]);
});
afterAll(async () => harness.stop());

test("sandbox A never sees B's attempts, likes, votes, messages, hearts, notes or challenges", async () => {
  const state = await loadStateFor(A);
  expect(state.community.map((p) => p.id)).not.toContain("b-photo");
  expect(state.community.map((p) => p.id)).toContain("w2231521");
  expect(state.vote).toBe("");
  const lounge = await channelFor(A, "lounge");
  expect(lounge.map((m) => m.id)).not.toContain("b-msg");
  expect(lounge.find((m) => m.id === "msg-s1")?.hearts).toBe(41);
  const queue = await creatorQueueFor(A_SOO);
  expect(queue.records.map((r) => r.id)).not.toContain("local:b-photo");
  expect(queue.records.map((r) => r.id)).toContain("local:st-helen");
  expect(queue.replies["local:st-helen"]).toBeUndefined();
  expect((await activeChallenges(A)).map((c) => c.id)).not.toContain("b-tea");
  expect((await activeChallenges(B)).map((c) => c.id)).toContain("b-tea");
});

test("like counts shown to A exclude B's likes", async () => {
  const wall = (await loadStateFor(A)).community.find((p) => p.id === "w2231521");
  expect(wall?.likes).toBe(59);
  expect((await loadStateFor(B)).community.find((p) => p.id === "w2231521")?.likes).toBe(59 + 1);
  expect((await loadStateFor(REAL)).community.find((p) => p.id === "w2231521")?.likes).toBe(59 + 1);
});

test("a demo visitor never sees real users' photos, sent requests, votes or lounge messages", async () => {
  await harness.db.insert(schema.messages).values({ id: "r-msg", channel: "lounge", userId: REAL.id, text: "Members only" });
  expect((await loadStateFor(A)).community.map((p) => p.id)).not.toContain("r-photo");
  expect((await creatorQueueFor(A_SOO)).records.map((r) => r.id)).not.toContain("local:r-photo");
  expect((await channelFor(A, "lounge")).map((m) => m.id)).not.toContain("r-msg");
  // Only the sample votes; the real user's vote for "note" must not leak in (it would make it 288).
  expect((await studioStatsFor(A_SOO)).votes).toEqual({ walk: 412, note: 287 });
});

test("real users never see guest content", async () => {
  const state = await loadStateFor(REAL);
  expect(state.community.map((p) => p.id)).not.toContain("b-photo");
  expect(state.community.map((p) => p.id)).toContain("r-photo");
  expect((await channelFor(REAL, "lounge")).map((m) => m.id)).not.toContain("b-msg");
  expect((await creatorQueueFor(REAL_SOO)).records.map((r) => r.id)).not.toContain("local:b-photo");
});

test("Overview counts only real users", async () => {
  const stats = await studioStatsFor(REAL_SOO);
  expect(stats.members).toBe(1);
  expect(stats.photos).toBe(1);
  expect(stats.votes).toEqual({ note: 1 });
});

test("the viewer's own demo creator note beats the persona note", async () => {
  expect((await loadStateFor(A)).community.find((p) => p.id === "maya")?.sooPick).toBe("A's note");
  expect((await loadStateFor(B)).community.find((p) => p.id === "maya")?.sooPick).toBe("The kitchen survived, and so did you. I love this.");
});

test("the template user's rows appear nowhere", async () => {
  const state = await loadStateFor(REAL);
  expect(state.community.some((p) => p.id.startsWith("olivia"))).toBe(false);
  expect((await channelFor(REAL, "lounge")).some((m) => m.id === "olivia-msg-1")).toBe(false);
  expect((await creatorQueueFor(REAL_SOO)).records.some((r) => r.id.startsWith("local:olivia"))).toBe(false);
});

test("loadState reports membership and the open poll", async () => {
  expect((await loadStateFor(B)).circle).toBe(true);
  expect((await loadStateFor(A)).circle).toBe(false);
  const state = await loadStateFor(REAL);
  expect(state.vote).toBe("note");
  expect(state.poll?.options.map((o) => o.id)).toEqual(["walk", "note"]);
});

test("a demo Soo sees sample business numbers on top of the sandbox, a real creator does not", async () => {
  const demo = await studioStatsFor(A_SOO);
  expect(demo.sample?.months).toHaveLength(6);
  expect(demo.sample?.members.at(-1)).toBe(1284);
  expect(demo.members).toBeGreaterThanOrEqual(1284);
  expect(demo.votes.walk).toBeGreaterThanOrEqual(412);
  const real = await studioStatsFor(REAL_SOO);
  expect(real.sample).toBeUndefined();
  expect(real.members).toBe(1);
});
