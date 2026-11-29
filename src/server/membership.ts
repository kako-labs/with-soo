// Circle membership is derived from subscriptions (spec §6-1 rule 4).
import { and, gt, inArray } from "drizzle-orm";
import { getDb, schema } from "@/server/db";

const { subscriptions } = schema;
const ACTIVE = ["active", "trialing"] as const;

/** Members among the given user ids. */
export async function membersAmong(userIds: string[], now = new Date()): Promise<Set<string>> {
  if (!userIds.length) return new Set();
  const rows = await getDb()
    .select({ userId: subscriptions.userId })
    .from(subscriptions)
    .where(and(inArray(subscriptions.userId, userIds), inArray(subscriptions.status, [...ACTIVE]), gt(subscriptions.currentPeriodEnd, now)));
  return new Set(rows.map((r) => r.userId));
}

export async function isMember(userId: string, now = new Date()): Promise<boolean> {
  return (await membersAmong([userId], now)).has(userId);
}
