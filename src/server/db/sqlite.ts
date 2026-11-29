import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { readMigrationFiles } from "drizzle-orm/migrator";
import * as schema from "./schema";
import { seedDemoData } from "./seed";

export type Db = ReturnType<typeof drizzle<typeof schema>>;

function migrateDatabase(client: Database.Database) {
  const migrations = readMigrationFiles({ migrationsFolder: join(process.cwd(), "drizzle", "sqlite") });
  client.exec(`CREATE TABLE IF NOT EXISTS __drizzle_migrations (
    id INTEGER PRIMARY KEY, hash TEXT NOT NULL, created_at NUMERIC
  )`);
  const latest = client
    .prepare<[], { created_at: number }>("SELECT created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1")
    .get();
  const record = client.prepare("INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)");
  for (const migration of migrations) {
    if (latest && latest.created_at >= migration.folderMillis) continue;
    for (const statement of migration.sql) client.exec(statement);
    record.run(migration.hash, migration.folderMillis);
  }
}

function connectDatabase(filename: string): Db {
  if (filename !== ":memory:") mkdirSync(dirname(/*turbopackIgnore: true*/ filename), { recursive: true });
  const client = new Database(filename);
  try {
    client.pragma("foreign_keys = ON");
    return drizzle(client, { schema });
  } catch (error) {
    client.close();
    throw error;
  }
}

/** Opens and migrates a SQLite file. Demo records are opt-in for callers outside the app. */
export function openDatabase(filename: string, { seedDemo = false }: { seedDemo?: boolean } = {}): Db {
  const db = connectDatabase(filename);
  const client = db.$client;
  try {
    client.pragma("journal_mode = WAL");
    // Read and apply migration history under a write lock for simultaneous first opens.
    client.transaction(() => migrateDatabase(client)).immediate();
    if (seedDemo) seedDemoData(db);
    return db;
  } catch (error) {
    client.close();
    throw error;
  }
}

/** Validates, migrates and populates a target atomically, preserving its journal mode. */
export function initializeDatabase(
  filename: string,
  validate: (client: Database.Database) => void,
  write: (db: Db) => void,
): void {
  const db = connectDatabase(filename);
  const client = db.$client;
  try {
    client.transaction(() => {
      validate(client);
      migrateDatabase(client);
      write(db);
    }).immediate();
  } finally {
    client.close();
  }
}
