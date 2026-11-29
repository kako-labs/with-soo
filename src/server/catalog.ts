import { desc } from "drizzle-orm";
import { getDb, schema } from "./db";
import { challenges } from "@/lib/mock/challenges";
import { CATEGORY_LABELS, isChallengeAvailable, toFanChallenge } from "@/lib/challenge-catalog";
import type { Category, Challenge, StudioChallenge } from "@/lib/types";

export function toStudioChallenge(row: typeof schema.studioChallenges.$inferSelect): StudioChallenge {
  return {
    ...row, category: Object.hasOwn(CATEGORY_LABELS, row.category) ? CATEGORY_LABELS[row.category as Category] : row.category,
    status: row.status === "live" || row.status === "scheduled" ? row.status : "draft",
    updatedAt: row.updatedAt.getTime(),
  };
}

/** New published challenges lead discovery; starter challenges remain available. */
export async function activeChallenges(now = new Date()): Promise<Challenge[]> {
  const db = await getDb();
  const rows = await db.select().from(schema.studioChallenges).orderBy(desc(schema.studioChallenges.updatedAt));
  return [...rows.map(toStudioChallenge).filter((c) => isChallengeAvailable(c, now)).map(toFanChallenge), ...Object.values(challenges)];
}
