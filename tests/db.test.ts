import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getDb, openDatabase, schema } from "../src/server/db";

let directory: string;
let filename: string;
let db: Awaited<ReturnType<typeof getDb>> | undefined;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), "with-soo-db-test-"));
  filename = join(directory, "app.sqlite");
});

afterEach(() => {
  db?.$client.close();
  db = undefined;
  vi.unstubAllEnvs();
  rmSync(directory, { recursive: true, force: true });
});

test("getDb writes a SQLite file at SQLITE_PATH", async () => {
  vi.stubEnv("SQLITE_PATH", filename);
  vi.stubEnv("DEMO_MODE", "false");
  db = await getDb();
  const header = existsSync(filename) ? readFileSync(filename).subarray(0, 16).toString() : null;
  expect(header).toBe("SQLite format 3\0");
  expect(db.select().from(schema.users).all()).toEqual([]);
});

test("reopens persisted timestamps, booleans and recipe arrays", () => {
  db = openDatabase(filename);
  const createdAt = new Date("2026-03-03T17:52:33.456Z");
  db.insert(schema.users).values({ id: "fan", name: "Fan", circle: true, createdAt }).run();
  db.insert(schema.attempts).values({
    id: "entry", userId: "fan", challengeId: "tea", title: "Make tea", youtube: false, request: true, createdAt,
  }).run();
  db.insert(schema.studioChallenges).values({
    id: "tea", title: "Make tea", short: "Tea", ingredients: [{ name: "Ginger", link: "https://example.com" }],
    steps: ["Slice ginger", "Steep"], createdAt,
  }).run();

  db.$client.close();
  db = openDatabase(filename);

  expect(db.select().from(schema.users).get()).toMatchObject({ id: "fan", circle: true, createdAt });
  expect(db.select().from(schema.attempts).get()).toMatchObject({ id: "entry", youtube: false, request: true, createdAt });
  expect(db.select().from(schema.studioChallenges).get()).toMatchObject({
    id: "tea",
    ingredients: [{ name: "Ginger", link: "https://example.com" }],
    steps: ["Slice ginger", "Steep"],
    createdAt,
    updatedAt: expect.any(Date),
  });
});

test("enforces user foreign keys and cascades deletes for hearts on sample messages", () => {
  const opened = openDatabase(filename);
  db = opened;
  const record = { userId: "fan", messageId: "sample-message" };
  expect(() => opened.insert(schema.messageHearts).values(record).run()).toThrow(/FOREIGN KEY/);
  db.insert(schema.users).values({ id: "fan", name: "Fan" }).run();
  db.insert(schema.messageHearts).values(record).run();
  db.insert(schema.messageHearts).values(record).onConflictDoNothing().run();
  expect(db.select().from(schema.messageHearts).all()).toHaveLength(1);

  db.delete(schema.users).where(eq(schema.users.id, "fan")).run();
  expect(db.select().from(schema.messageHearts).all()).toEqual([]);
});

test("upserts a vote in place and keeps replies to sample records", () => {
  db = openDatabase(filename);
  db.insert(schema.users).values([{ id: "fan", name: "Fan" }, { id: "soo", name: "Soo", role: "creator" }]).run();
  const updatedAt = new Date("2026-09-04T00:00:00.027Z");
  db.insert(schema.votes).values({ userId: "fan", optionId: "walk" }).run();
  db.insert(schema.votes).values({ userId: "fan", optionId: "tea" }).onConflictDoUpdate({
    target: schema.votes.userId, set: { optionId: "tea", updatedAt },
  }).run();
  db.insert(schema.reactions).values({ attemptId: "sample-record", creatorId: "soo", text: "Hello" }).run();
  db.insert(schema.reactions).values({ attemptId: "sample-record", creatorId: "soo", text: "Hello again" })
    .onConflictDoUpdate({ target: schema.reactions.attemptId, set: { text: "Hello again" } }).run();

  expect(db.select().from(schema.votes).all()).toEqual([{ userId: "fan", optionId: "tea", updatedAt }]);
  expect(db.select().from(schema.reactions).all()).toMatchObject([{ attemptId: "sample-record", text: "Hello again" }]);
});

test("seeds demo records once and preserves later changes across reopens", () => {
  db = openDatabase(filename, { seedDemo: true });
  const demoAttempts = db.select().from(schema.attempts).all();
  expect(demoAttempts).toHaveLength(4);
  expect(db.select().from(schema.messages).all()).toHaveLength(1);
  db.update(schema.users).set({ circle: false }).where(eq(schema.users.id, "olivia")).run();
  db.delete(schema.attempts).run();
  db.$client.close();
  db = openDatabase(filename, { seedDemo: true });

  expect(db.select().from(schema.attempts).all()).toEqual([]);
  expect(db.select().from(schema.messages).all()).toHaveLength(1);
  expect(db.select().from(schema.users).where(eq(schema.users.id, "olivia")).get()?.circle).toBe(false);

  db.delete(schema.reactions).run();
  db.delete(schema.users).run();
  db.$client.close();
  db = openDatabase(filename, { seedDemo: true });
  expect(db.select().from(schema.users).all()).toEqual([]);
});
