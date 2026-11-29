// Circle membership is derived from subscriptions (spec §6-1 rule 4).
import { randomUUID } from "node:crypto";
import { and, eq, gt, inArray, lte } from "drizzle-orm";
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

/**
 * Applies one payment webhook event to `subscriptions`. The event id is recorded only after the
 * change succeeds, so a failure is retried by the provider; applying twice is harmless (upsert by
 * subscription id, older events never overwrite newer state).
 */
export async function applyPaymentEvent(event: PaymentEvent): Promise<"applied" | "duplicate"> {
  const db = getDb();
  const { paymentEvents } = schema;
  if ((await db.select({ id: paymentEvents.id }).from(paymentEvents).where(eq(paymentEvents.id, event.id))).length) return "duplicate";
  await applyToSubscription(event);
  await db.insert(paymentEvents).values({ id: event.id, type: event.type }).onConflictDoNothing({ target: paymentEvents.id });
  return "applied";
}

async function applyToSubscription(event: PaymentEvent): Promise<void> {
  const db = getDb();
  if (!event.subscriptionId) return;

  const find = async () =>
    (await db.select().from(subscriptions).where(eq(subscriptions.providerSubscriptionId, event.subscriptionId!)))[0];
  let current = await find();
  if (!current) {
    if (!event.userId) return;
    // A user always exists before checkout, so a missing one was deleted (an expired demo sandbox):
    // acknowledge the event instead of failing it forever.
    if (!(await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, event.userId))).length) return;
    // checkout.session.completed has no period yet: assume one month until the subscription event refines it.
    const periodEnd = event.currentPeriodEnd ?? new Date(event.createdAt.getTime() + 31 * 86_400_000);
    const created = await db.insert(subscriptions).values({
      id: randomUUID(), userId: event.userId, planId: "circle-monthly", provider: "stripe",
      providerCustomerId: event.customerId, providerSubscriptionId: event.subscriptionId,
      status: event.status ?? "incomplete", currentPeriodEnd: periodEnd, cancelAtPeriodEnd: event.cancelAtPeriodEnd,
      createdAt: event.createdAt, updatedAt: event.createdAt,
    }).onConflictDoNothing({ target: subscriptions.providerSubscriptionId }).returning({ id: subscriptions.id });
    if (created.length) return;
    // Another event for the same subscription created the row a moment earlier: merge into it.
    current = await find();
    if (!current) return;
  }
  if (!current.providerCustomerId && event.customerId) {
    await db.update(subscriptions).set({ providerCustomerId: event.customerId }).where(eq(subscriptions.id, current.id));
  }
  const patch: Partial<typeof subscriptions.$inferInsert> = { cancelAtPeriodEnd: event.cancelAtPeriodEnd, updatedAt: event.createdAt };
  if (event.status) patch.status = event.status;
  if (event.currentPeriodEnd) patch.currentPeriodEnd = event.currentPeriodEnd;
  // Compare and set in one statement, so an older event never overwrites a newer one, even concurrently.
  await db.update(subscriptions).set(patch)
    .where(and(eq(subscriptions.id, current.id), lte(subscriptions.updatedAt, event.createdAt)));
}

/** Ends a demo subscription immediately (guests and samples never go through a provider). */
export async function cancelDemoSubscription(userId: string): Promise<boolean> {
  const rows = await getDb().update(subscriptions).set({ status: "canceled", updatedAt: new Date() })
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.provider, "demo"), inArray(subscriptions.status, [...ACTIVE])))
    .returning({ id: subscriptions.id });
  return rows.length > 0;
}
