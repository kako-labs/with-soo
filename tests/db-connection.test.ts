import { sql } from "drizzle-orm";
import { expect, test } from "vitest";
import { startTestDb } from "./helpers/db";

test("test database answers a query", async () => {
  const { db, stop } = await startTestDb();
  const rows = await db.execute(sql`select 1 as one`);
  expect((rows as { rows?: unknown[] }).rows?.[0] ?? (rows as unknown[])[0]).toMatchObject({ one: 1 });
  await stop();
});
