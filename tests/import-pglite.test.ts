import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, watch, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, test } from "vitest";
import { openDatabase, schema } from "../src/server/db";

let directory: string;
let source: string;
let uploads: string;

beforeAll(async () => {
  directory = mkdtempSync(join(tmpdir(), "with-soo-import-test-"));
  source = join(directory, "pglite");
  uploads = join(directory, "uploads");
  mkdirSync(uploads);
  writeFileSync(join(uploads, "tea.jpg"), "existing photo");

  const legacy = new PGlite(source);
  try {
    await migrate(drizzle(legacy), { migrationsFolder: "drizzle" });
    await legacy.exec(`
      INSERT INTO users (id, name, role, circle, created_at) VALUES
        ('legacy-fan', 'Fan', 'fan', true, '2025-08-12T08:01:23.456Z'),
        ('legacy-creator', 'Creator', 'creator', false, '2025-08-12T08:01:23.456Z');
      INSERT INTO studio_challenges (id, title, short, ingredients, steps, status, created_at, updated_at) VALUES
        ('legacy-challenge', 'Steep some tea', 'Tea', '[{"name":"Ginger"}]', '["Steep"]', 'live',
         '2025-08-12T08:01:23.456Z', '2025-08-13T08:00:00.040Z');
      INSERT INTO attempts (id, user_id, challenge_id, title, youtube, request, image_url, parent_id, created_at) VALUES
        ('first', 'legacy-fan', 'legacy-challenge', 'Tea', false, true, '/api/uploads/tea.jpg', NULL, '2025-08-12T08:01:23.456Z'),
        ('retry', 'legacy-fan', 'legacy-challenge', 'Tea', true, false, '', 'first', '2025-08-13T08:00:00.040Z');
      INSERT INTO reactions (attempt_id, creator_id, text, created_at) VALUES
        ('first', 'legacy-creator', 'Happy steeping', '2025-08-12T08:01:23.456Z');
      INSERT INTO likes (user_id, post_id, created_at) VALUES
        ('legacy-fan', 'sample-post', '2025-08-12T08:01:23.456Z');
      INSERT INTO votes (user_id, option_id, updated_at) VALUES
        ('legacy-fan', 'tea', '2025-08-12T08:01:23.456Z');
      INSERT INTO messages (id, challenge_id, user_id, text, created_at) VALUES
        ('legacy-message', 'lounge', 'legacy-fan', 'Tea is ready', '2025-08-12T08:01:23.456Z');
    `);
  } finally {
    await legacy.close();
  }
}, 20_000);

afterAll(() => rmSync(directory, { recursive: true, force: true }));

function runImport(target: string) {
  return spawnSync(process.execPath, importArgs(target), {
    encoding: "utf8", env: { ...process.env, UPLOAD_DIR: uploads }, timeout: 20_000,
  });
}

function importArgs(target: string) {
  return ["--import", "tsx", "scripts/import-pglite.ts", source, target];
}

function snapshotFiles(path: string): string {
  const hash = createHash("sha256");
  for (const entry of readdirSync(path, { encoding: "utf8", recursive: true }).sort()) {
    const filename = join(path, entry);
    if (lstatSync(filename).isFile()) hash.update(entry).update(readFileSync(filename));
  }
  return hash.digest("hex");
}

test("imports all legacy tables with stable IDs, dates and upload links", () => {
  const target = join(directory, "imported.sqlite");
  const originalSource = snapshotFiles(source);

  const result = runImport(target);

  expect(result.status, result.stderr || result.error?.message).toBe(0);
  expect(snapshotFiles(source)).toBe(originalSource);
  expect(readFileSync(join(uploads, "tea.jpg"), "utf8")).toBe("existing photo");
  const db = openDatabase(target, { seedDemo: true });
  try {
    const createdAt = new Date("2025-08-12T08:01:23.456Z");
    const updatedAt = new Date("2025-08-13T08:00:00.040Z");
    expect(db.select().from(schema.users).all()).toEqual(expect.arrayContaining([
      { id: "legacy-fan", name: "Fan", role: "fan", circle: true, createdAt },
      { id: "legacy-creator", name: "Creator", role: "creator", circle: false, createdAt },
    ]));
    expect(db.select().from(schema.users).all()).toHaveLength(2);
    expect(db.select().from(schema.attempts).all()).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "first", userId: "legacy-fan", request: true, youtube: false, imageUrl: "/api/uploads/tea.jpg", createdAt }),
      expect.objectContaining({ id: "retry", challengeId: "legacy-challenge", parentId: "first", request: false, youtube: true, createdAt: updatedAt }),
    ]));
    expect(db.select().from(schema.reactions).all()).toEqual([
      { attemptId: "first", creatorId: "legacy-creator", text: "Happy steeping", createdAt },
    ]);
    expect(db.select().from(schema.likes).all()).toEqual([{ userId: "legacy-fan", postId: "sample-post", createdAt }]);
    expect(db.select().from(schema.votes).all()).toEqual([{ userId: "legacy-fan", optionId: "tea", updatedAt: createdAt }]);
    expect(db.select().from(schema.messages).all()).toMatchObject([
      { id: "legacy-message", challengeId: "lounge", userId: "legacy-fan", text: "Tea is ready", createdAt },
    ]);
    expect(db.select().from(schema.studioChallenges).all()).toMatchObject([
      { id: "legacy-challenge", ingredients: [{ name: "Ginger" }], steps: ["Steep"], createdAt, updatedAt },
    ]);
  } finally {
    db.$client.close();
  }
}, 25_000);

test("leaves a populated SQLite target unchanged", () => {
  const target = join(directory, "populated.sqlite");
  const db = openDatabase(target);
  db.insert(schema.studioChallenges).values({ id: "existing", title: "Existing", short: "Existing" }).run();
  db.$client.close();
  const originalTarget = readFileSync(target);

  const result = runImport(target);

  expect(result.status).toBe(1);
  expect(result.stderr).toMatch(/target SQLite database is populated/i);
  expect(readFileSync(target)).toEqual(originalTarget);
}, 25_000);

test("leaves the schema and journal unchanged if another writer populates the target during the copy", async () => {
  const target = join(directory, "raced.sqlite");
  const copyRoot = join(directory, "race-temp");
  mkdirSync(copyRoot);
  const { promise: copying, resolve: copyStarted } = Promise.withResolvers<void>();
  const watcher = watch(copyRoot, (_, name) => {
    if (name?.startsWith("with-soo-pglite-import-")) copyStarted();
  });
  try {
    const result = new Promise<{ code: number | string; stderr: string }>((resolve) => {
      execFile(process.execPath, importArgs(target), {
        encoding: "utf8", timeout: 20_000,
        env: { ...process.env, TMPDIR: copyRoot, TMP: copyRoot, TEMP: copyRoot },
      }, (error, _, stderr) => resolve({ code: error ? (error.code ?? "process failed") : 0, stderr }));
    });
    await Promise.race([copying, result.then(({ stderr }) => { throw new Error(`Import finished before the source copy: ${stderr}`); })]);

    const writer = new Database(target);
    writer.exec("CREATE TABLE external_records (value TEXT NOT NULL); INSERT INTO external_records VALUES ('keep me');");
    writer.close();
    const originalTarget = readFileSync(target);

    const { code, stderr } = await result;
    expect(code).toBe(1);
    expect(stderr).toMatch(/target SQLite database is populated/i);
    const reopened = new Database(target, { readonly: true });
    try {
      expect({
        journalMode: reopened.pragma("journal_mode", { simple: true }),
        tables: reopened.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name").pluck().all(),
        records: reopened.prepare("SELECT value FROM external_records").pluck().all(),
      }).toEqual({ journalMode: "delete", tables: ["external_records"], records: ["keep me"] });
    } finally {
      reopened.close();
    }
    expect(readFileSync(target)).toEqual(originalTarget);
  } finally {
    watcher.close();
  }
}, 25_000);

test("rolls back earlier tables when a later insert fails", () => {
  const target = join(directory, "failed-import.sqlite");
  const db = openDatabase(target);
  db.$client.exec(`
    CREATE TRIGGER reject_message BEFORE INSERT ON messages
    BEGIN
      SELECT RAISE(ABORT, 'fixture rejects messages');
    END;
  `);
  db.$client.close();

  const result = runImport(target);

  expect(result.status).toBe(1);
  expect(result.stderr).toMatch(/fixture rejects messages/);
  const reopened = openDatabase(target);
  try {
    expect(reopened.select().from(schema.users).all()).toEqual([]);
    expect(reopened.select().from(schema.attempts).all()).toEqual([]);
    expect(reopened.select().from(schema.studioChallenges).all()).toEqual([]);
  } finally {
    reopened.$client.close();
  }
}, 25_000);

test("rejects a target path inside the legacy source directory", () => {
  const target = join(source, "wrong-target.sqlite");
  const result = runImport(target);

  expect(result.status).toBe(1);
  expect(result.stderr).toMatch(/target.*inside the PGlite source/i);
  expect(existsSync(target)).toBe(false);
});
