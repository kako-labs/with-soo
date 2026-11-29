import { lstatSync, readlinkSync, realpathSync } from "node:fs";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import type Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "../src/server/db/schema";
import { initializeDatabase } from "../src/server/db/sqlite";

function resolveTarget(filename: string): string {
  try {
    return realpathSync(filename);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    if (lstatSync(filename, { throwIfNoEntry: false })?.isSymbolicLink()) {
      return resolveTarget(resolve(dirname(filename), readlinkSync(filename)));
    }
    return join(resolveTarget(dirname(filename)), basename(filename));
  }
}

function ensureTargetEmpty(client: Database.Database) {
  const tables = client.prepare<[], { name: string }>(`
    SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*'
      AND name NOT IN ('__drizzle_migrations', 'demo_seed')
  `).all();
  for (const { name } of tables) {
    const quoted = `"${name.replaceAll('"', '""')}"`;
    if (client.prepare(`SELECT 1 FROM ${quoted} LIMIT 1`).get()) {
      throw new Error(`The target SQLite database is populated (${name}). Choose a new or empty target.`);
    }
  }
}

async function readLegacyRows(source: string) {
  const workspace = await mkdtemp(join(tmpdir(), "with-soo-pglite-import-"));
  try {
    const copy = join(workspace, "pglite");
    await cp(source, copy, { recursive: true, dereference: true });
    const legacy = new PGlite(copy);
    try {
      // Older sources may lack the latest legacy tables. Apply their migrations only to the copy.
      await migrate(drizzle(legacy), { migrationsFolder: join(process.cwd(), "drizzle") });
      return await legacy.transaction(async (tx) => {
        const read = async <Row>(query: string) => (await tx.query<Row>(query)).rows;
        return {
          users: await read<typeof schema.users.$inferSelect>(`
            SELECT id, name, role, circle, created_at AS "createdAt" FROM users
          `),
          studioChallenges: await read<typeof schema.studioChallenges.$inferSelect>(`
            SELECT id, title, short, category, cover, "time", description, tiny, "full", ingredients, steps, status,
              starts_on AS "startsOn", created_at AS "createdAt", updated_at AS "updatedAt" FROM studio_challenges
          `),
          attempts: await read<typeof schema.attempts.$inferSelect>(`
            SELECT id, user_id AS "userId", challenge_id AS "challengeId", title, note, visibility, youtube, request,
              image_url AS "imageUrl", filename, path, parent_id AS "parentId", created_at AS "createdAt" FROM attempts
          `),
          reactions: await read<typeof schema.reactions.$inferSelect>(`
            SELECT attempt_id AS "attemptId", creator_id AS "creatorId", text, created_at AS "createdAt" FROM reactions
          `),
          likes: await read<typeof schema.likes.$inferSelect>(`
            SELECT user_id AS "userId", post_id AS "postId", created_at AS "createdAt" FROM likes
          `),
          votes: await read<typeof schema.votes.$inferSelect>(`
            SELECT user_id AS "userId", option_id AS "optionId", updated_at AS "updatedAt" FROM votes
          `),
          messages: await read<typeof schema.messages.$inferSelect>(`
            SELECT id, challenge_id AS "challengeId", user_id AS "userId", text, image_url AS "imageUrl",
              created_at AS "createdAt" FROM messages
          `),
        };
      });
    } finally {
      await legacy.close();
    }
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw new Error("Usage: npm run db:import-pglite -- <PGlite directory> <SQLite file>");

  const source = realpathSync(args[0]);
  if (!lstatSync(join(source, "PG_VERSION"), { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Expected a PGlite source directory at ${source}`);
  }
  const target = resolveTarget(resolve(args[1]));
  const fromSource = relative(source, target);
  if (!isAbsolute(fromSource) && fromSource !== ".." && !fromSource.startsWith(`..${sep}`)) {
    throw new Error("The SQLite target cannot be inside the PGlite source directory.");
  }
  const rows = await readLegacyRows(source);
  initializeDatabase(target, ensureTargetEmpty, (db) => {
    for (const row of rows.users) db.insert(schema.users).values(row).run();
    for (const row of rows.studioChallenges) db.insert(schema.studioChallenges).values(row).run();
    for (const row of rows.attempts) db.insert(schema.attempts).values(row).run();
    for (const row of rows.reactions) db.insert(schema.reactions).values(row).run();
    for (const row of rows.likes) db.insert(schema.likes).values(row).run();
    for (const row of rows.votes) db.insert(schema.votes).values(row).run();
    for (const row of rows.messages) db.insert(schema.messages).values(row).run();
  });

  const rowCount = Object.values(rows).reduce((count, table) => count + table.length, 0);
  console.log(`Imported ${rowCount} rows into ${target}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
