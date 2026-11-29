// One Drizzle client per server instance (Netlify recommends module scope).
// The netlify-db adapter reads the connection from the Netlify runtime and picks
// the right driver (serverless HTTP/pool in functions, node-postgres under `netlify dev`).
import type { PgAsyncDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/netlify-db";
import * as schema from "./schema";

export type Db = PgAsyncDatabase<PgQueryResultHKT, typeof schema>;

let instance: Db | null = null;
let override: Db | null = null;

export function getDb(): Db {
  if (override) return override;
  instance ??= drizzle({ schema }) as unknown as Db;
  return instance;
}

/** Tests point the app at an isolated database; pass null to restore. */
export function setDbForTests(db: Db | null): void {
  override = db;
}
