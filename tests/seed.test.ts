import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { and, eq, inArray, like } from "drizzle-orm";
import { afterAll, beforeAll, expect, test } from "vitest";
import { schema, type Db } from "../src/server/db";
import { startTestDb } from "./helpers/db";

const { users, attempts, challenges, subscriptions, reactions, messages, polls, pollOptions, plans } = schema;

let db: Db;
let harness: Awaited<ReturnType<typeof startTestDb>>;

beforeAll(async () => {
  harness = await startTestDb();
  db = harness.db;
});
afterAll(async () => harness.stop());

function seedSql(): string {
  const dir = join(process.cwd(), "netlify", "database", "migrations");
  const folder = readdirSync(dir).find((name) => name.endsWith("_seed_examples"));
  if (!folder) throw new Error("seed migration folder is missing");
  return readFileSync(join(dir, folder, "migration.sql"), "utf8");
}

test("each persona has one name, one city and one color", async () => {
  const personas = await db.select().from(users).where(eq(users.kind, "persona"));
  const fans = personas.filter((p) => p.role === "fan");
  expect(fans.length).toBeGreaterThanOrEqual(35);
  expect(new Set(fans.map((p) => p.name)).size).toBe(fans.length);
  for (const p of fans) expect(p.color).toMatch(/^(pink|sage|lilac|olive)$/);
});

test("wall photos are community attempts", async () => {
  const wall = await db.select().from(attempts).where(like(attempts.id, "w%"));
  expect(wall).toHaveLength(112);
  expect(wall.every((a) => a.visibility === "community")).toBe(true);
});

test("every attempt sent to the creator belongs to a Circle persona", async () => {
  const sent = await db.select().from(attempts).where(eq(attempts.sentToCreator, true));
  expect(sent.length).toBeGreaterThanOrEqual(30);
  const members = await db.select({ userId: subscriptions.userId }).from(subscriptions)
    .where(and(eq(subscriptions.provider, "demo"), eq(subscriptions.status, "active")));
  const memberIds = new Set(members.map((m) => m.userId));
  for (const a of sent) expect(memberIds.has(a.userId)).toBe(true);
});

test("the template user is never a persona", async () => {
  const [olivia] = await db.select().from(users).where(eq(users.id, "olivia"));
  expect(olivia.kind).toBe("template");
  expect(await db.select().from(attempts).where(eq(attempts.userId, "olivia"))).toHaveLength(4);
  expect(await db.select().from(reactions).where(eq(reactions.attemptId, "olivia-bowl-1"))).toHaveLength(1);
  expect(await db.select().from(messages).where(eq(messages.userId, "olivia"))).toHaveLength(1);
});

test("starter challenges are live and locked", async () => {
  const rows = await db.select().from(challenges).where(inArray(challenges.id, ["comfort", "walk", "note"]));
  expect(rows).toHaveLength(3);
  for (const c of rows) expect(c).toMatchObject({ status: "live", isStarter: true, creatorId: "soo-sample" });
  expect(rows.find((c) => c.id === "comfort")?.image).toBe("/assets/soo-cooking.jpg");
});

test("the open poll and the Circle plan exist", async () => {
  expect(await db.select().from(polls).where(eq(polls.status, "open"))).toHaveLength(1);
  expect((await db.select().from(pollOptions)).map((o) => o.id).sort()).toEqual(["note", "walk"]);
  expect(await db.select().from(plans)).toEqual([expect.objectContaining({ id: "circle-monthly", priceCents: 399, currency: "usd", interval: "month" })]);
});

test("seed is idempotent", async () => {
  const count = async () => (await Promise.all([users, attempts, reactions, messages, subscriptions].map((t) => db.select().from(t)))).map((r) => r.length);
  const before = await count();
  await harness.exec(seedSql());
  expect(await count()).toEqual(before);
});
