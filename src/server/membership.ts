// Circle membership is derived from subscriptions (spec §6-1 rule 4).
import { randomUUID } from "node:crypto";
import { and, eq, gt, inArray } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { PaymentEvent } from "@/server/payments/provider";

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

/** Applies one payment webhook event to `subscriptions`, once per event id. Older events never overwrite newer state. */
export async function applyPaymentEvent(event: PaymentEvent): Promise<"applied" | "duplicate"> {
  const db = getDb();
  const { paymentEvents } = schema;
  const [fresh] = await db.insert(paymentEvents).values({ id: event.id, type: event.type })
    .onConflictDoNothing({ target: paymentEvents.id }).returning();
  if (!fresh) return "duplicate";
  if (!event.subscriptionId) return "applied";

  const [current] = await db.select().from(subscriptions).where(eq(subscriptions.providerSubscriptionId, event.subscriptionId));
  if (!current) {
    if (!event.userId) return "applied";
    // checkout.session.completed has no period yet: assume one month until the subscription event refines it.
    const periodEnd = event.currentPeriodEnd ?? new Date(event.createdAt.getTime() + 31 * 86_400_000);
    await db.insert(subscriptions).values({
      id: randomUUID(), userId: event.userId, planId: "circle-monthly", provider: "stripe",
      providerCustomerId: event.customerId, providerSubscriptionId: event.subscriptionId,
      status: event.status ?? "incomplete", currentPeriodEnd: periodEnd, cancelAtPeriodEnd: event.cancelAtPeriodEnd,
      createdAt: event.createdAt, updatedAt: event.createdAt,
    }).onConflictDoNothing();
    return "applied";
  }
  const patch: Partial<typeof subscriptions.$inferInsert> = {};
  if (!current.providerCustomerId && event.customerId) patch.providerCustomerId = event.customerId;
  if (event.createdAt >= current.updatedAt) {
    if (event.status) patch.status = event.status;
    if (event.currentPeriodEnd) patch.currentPeriodEnd = event.currentPeriodEnd;
    patch.cancelAtPeriodEnd = event.cancelAtPeriodEnd;
    patch.updatedAt = event.createdAt;
  }
  if (Object.keys(patch).length) await db.update(subscriptions).set(patch).where(eq(subscriptions.id, current.id));
  return "applied";
}

/** Ends a demo subscription immediately (guests and samples never go through a provider). */
export async function cancelDemoSubscription(userId: string): Promise<boolean> {
  const rows = await getDb().update(subscriptions).set({ status: "canceled", updatedAt: new Date() })
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.provider, "demo"), inArray(subscriptions.status, [...ACTIVE])))
    .returning({ id: subscriptions.id });
  return rows.length > 0;
}
