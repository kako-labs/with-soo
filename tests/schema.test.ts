import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { schema, type Db } from "../src/server/db";
import { startTestDb } from "./helpers/db";

const { sandboxes, users, challenges, attempts, reactions, likes, polls, pollOptions, votes, messages, messageHearts, plans, subscriptions } = schema;

let db: Db;
let harness: Awaited<ReturnType<typeof startTestDb>>;

beforeAll(async () => {
  harness = await startTestDb();
  db = harness.db;
});
afterAll(async () => harness.stop());
beforeEach(async () => harness.reset());

const later = () => new Date(Date.now() + 24 * 3_600_000);

test("deleting a sandbox removes its guests and everything they wrote", async () => {
  await db.insert(sandboxes).values({ id: "sb-1", expiresAt: later() });
  await db.insert(users).values([
    { id: "g-fan", kind: "guest", role: "fan", name: "Guest", sandboxId: "sb-1" },
    { id: "g-soo", kind: "guest", role: "creator", name: "Soo (demo)", sandboxId: "sb-1" },
  ]);
  await db.insert(challenges).values({ id: "ch-1", creatorId: "g-soo", title: "Tea", short: "Tea", status: "live" });
  await db.insert(attempts).values({ id: "a-1", userId: "g-fan", challengeId: "ch-1", title: "Tea" });
  await db.insert(reactions).values({ id: "r-1", attemptId: "a-1", creatorId: "g-soo", text: "Lovely" });
  await db.insert(likes).values({ userId: "g-fan", attemptId: "a-1" });
  await db.insert(polls).values({ id: "p-1", question: "Next?", status: "closed" });
  await db.insert(pollOptions).values({ pollId: "p-1", id: "walk", label: "Walk", image: "/assets/walk.jpg" });
  await db.insert(votes).values({ pollId: "p-1", userId: "g-fan", optionId: "walk" });
  await db.insert(messages).values({ id: "m-1", channel: "lounge", userId: "g-fan", text: "Hi", attemptId: "a-1" });
  await db.insert(messageHearts).values({ userId: "g-fan", messageId: "m-1" });
  await db.insert(plans).values({ id: "test-plan", name: "Test", priceCents: 100, currency: "usd", interval: "month" });
  await db.insert(subscriptions).values({ id: "s-1", userId: "g-fan", planId: "test-plan", provider: "demo", status: "active", currentPeriodEnd: later() });

  await db.delete(sandboxes).where(eq(sandboxes.id, "sb-1"));

  const ids = ["g-fan", "g-soo"];
  expect(await db.select().from(users).where(inArray(users.id, ids))).toHaveLength(0);
  expect(await db.select().from(challenges).where(eq(challenges.id, "ch-1"))).toHaveLength(0);
  expect(await db.select().from(attempts).where(eq(attempts.id, "a-1"))).toHaveLength(0);
  expect(await db.select().from(reactions).where(eq(reactions.id, "r-1"))).toHaveLength(0);
  expect(await db.select().from(likes).where(inArray(likes.userId, ids))).toHaveLength(0);
  expect(await db.select().from(votes).where(inArray(votes.userId, ids))).toHaveLength(0);
  expect(await db.select().from(messages).where(eq(messages.id, "m-1"))).toHaveLength(0);
  expect(await db.select().from(messageHearts).where(inArray(messageHearts.userId, ids))).toHaveLength(0);
  expect(await db.select().from(subscriptions).where(eq(subscriptions.id, "s-1"))).toHaveLength(0);
});

test("a guest without a sandbox is rejected", async () => {
  await expect(db.insert(users).values({ id: "lonely", kind: "guest", role: "fan", name: "Guest", sandboxId: null })).rejects.toThrow();
});

test("two creators can each leave one note on the same attempt", async () => {
  await db.insert(users).values([
    { id: "fan", kind: "real", role: "fan", name: "Fan" },
    { id: "soo-a", kind: "persona", role: "creator", name: "Soo" },
    { id: "soo-b", kind: "real", role: "creator", name: "Soo" },
  ]);
  await db.insert(challenges).values({ id: "ch", creatorId: "soo-a", title: "Walk", short: "Walk", status: "live" });
  await db.insert(attempts).values({ id: "a", userId: "fan", challengeId: "ch", title: "Walk" });
  await db.insert(reactions).values({ id: "r-a", attemptId: "a", creatorId: "soo-a", text: "One" });
  await db.insert(reactions).values({ id: "r-b", attemptId: "a", creatorId: "soo-b", text: "Two" });
  await expect(db.insert(reactions).values({ id: "r-c", attemptId: "a", creatorId: "soo-a", text: "Again" })).rejects.toThrow();
});
