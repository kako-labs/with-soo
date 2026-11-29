import { join } from "node:path";
import { NetlifyDB } from "@netlify/database-dev";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../../src/server/db/schema";
import { setDbForTests, type Db } from "../../src/server/db";

const MIGRATIONS = join(process.cwd(), "netlify", "database", "migrations");

/** Starts an in-memory Netlify Database, applies every migration and points the app at it. */
export async function startTestDb(): Promise<{ db: Db; exec(sql: string): Promise<unknown>; reset(): Promise<void>; stop(): Promise<void> }> {
  const server = new NetlifyDB({ logger: () => {} });
  const url = await server.start();
  await server.applyMigrations(MIGRATIONS);
  const pool = new pg.Pool({ connectionString: url, max: 4 });
  const db = drizzle({ client: pool, schema }) as unknown as Db;
  setDbForTests(db);
  return {
    db,
    exec: (statement: string) => server.exec(statement),
    async reset() {
      await server.reset();
      await server.applyMigrations(MIGRATIONS);
    },
    async stop() {
      setDbForTests(null);
      await pool.end();
      await server.stop();
    },
  };
}
