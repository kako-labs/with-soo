// App-level rate limits stored in Postgres (Netlify's Free plan allows only two
// platform rules). Fixed windows: one counter row per bucket per window.
import { lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

const { rateHits } = schema;

/** Counts one hit; false once the bucket is over `limit` within the current window. */
export async function hit(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
  const [row] = await getDb()
    .insert(rateHits)
    .values({ bucket, windowStart, count: 1 })
    .onConflictDoUpdate({ target: [rateHits.bucket, rateHits.windowStart], set: { count: sql`${rateHits.count} + 1` } })
    .returning({ count: rateHits.count });
  return row.count <= limit;
}

/** Drops counters older than a day. */
export async function pruneRateHits(): Promise<void> {
  await getDb().delete(rateHits).where(lt(rateHits.windowStart, new Date(Date.now() - 86_400_000)));
}

export class TooManyRequestsError extends Error {
  constructor() {
    super("Too many requests");
    this.name = "TooManyRequestsError";
  }
}

/** Throws when over the limit (for server functions). */
export async function limit(bucket: string, max: number, windowSeconds: number): Promise<void> {
  if (!(await hit(bucket, max, windowSeconds))) throw new TooManyRequestsError();
}
