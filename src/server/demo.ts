// Per-visitor demo sandboxes (spec §7-1). Each visitor gets a guest fan and a guest Soo
// in a fresh sandbox, seeded with a copy of the template user's history. Everything is
// removed when the sandbox expires (ON DELETE CASCADE + Blobs prefix delete).
import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNotNull, lt } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { deleteImagesByPrefix } from "@/server/storage";
import { getPaymentProvider } from "@/server/payments/stripe";
import { pruneRateHits } from "@/server/rate-limit";
import { DEMO_TTL_MS } from "@/server/session";

const { sandboxes, users, attempts, reactions, messages, subscriptions } = schema;
const TEMPLATE_ID = "olivia";

export interface DemoSandbox {
  sandboxId: string;
  fanId: string;
  creatorId: string;
}

/** Creates a sandbox and copies the template history into it. */
export async function startDemo(): Promise<DemoSandbox> {
  const db = getDb();
  const sandboxId = randomUUID();
  const fanId = randomUUID();
  const creatorId = randomUUID();
  const now = Date.now();
  const expiresAt = new Date(now + DEMO_TTL_MS);
  await db.insert(sandboxes).values({ id: sandboxId, expiresAt });
  try {
    await db.insert(users).values([
      { id: fanId, kind: "guest", role: "fan", name: "Guest", color: "olive", sandboxId },
      { id: creatorId, kind: "guest", role: "creator", name: "Soo (demo)", color: "lilac", sandboxId },
    ]);
    await db.insert(subscriptions).values({
      id: randomUUID(), userId: fanId, planId: "circle-monthly", provider: "demo", status: "active", currentPeriodEnd: expiresAt,
    });

    const [template] = await db.select().from(users).where(eq(users.id, TEMPLATE_ID));
    if (!template) return { sandboxId, fanId, creatorId };
    // Keep the template's ages relative to when it was seeded.
    const shift = (d: Date) => new Date(now - (template.createdAt.getTime() - d.getTime()));
    const source = await db.select().from(attempts).where(eq(attempts.userId, TEMPLATE_ID)).orderBy(asc(attempts.createdAt));
    const idOf = new Map(source.map((a) => [a.id, randomUUID()]));
    if (source.length) {
      await db.insert(attempts).values(source.map((a) => ({
        ...a, id: idOf.get(a.id)!, userId: fanId, parentId: a.parentId ? idOf.get(a.parentId) ?? null : null, createdAt: shift(a.createdAt),
      })));
      const notes = await db.select().from(reactions).where(inArray(reactions.attemptId, source.map((a) => a.id)));
      if (notes.length) {
        await db.insert(reactions).values(notes.map((r) => ({
          id: randomUUID(), attemptId: idOf.get(r.attemptId)!, creatorId, text: r.text,
          createdAt: shift(r.createdAt), updatedAt: shift(r.updatedAt),
        })));
      }
    }
    const said = await db.select().from(messages).where(eq(messages.userId, TEMPLATE_ID));
    if (said.length) {
      await db.insert(messages).values(said.map((m) => ({
        ...m, id: randomUUID(), userId: fanId, attemptId: m.attemptId ? idOf.get(m.attemptId) ?? null : null, createdAt: shift(m.createdAt),
      })));
    }
    return { sandboxId, fanId, creatorId };
  } catch (error) {
    // Without a transaction across drivers, undo by deleting the sandbox (cascades).
    await db.delete(sandboxes).where(eq(sandboxes.id, sandboxId)).catch(() => {});
    throw error;
  }
}

/** A demo visitor may have rejoined Circle through Stripe test checkout; stop those renewals. */
async function cancelPaidSubscriptions(sandboxId: string): Promise<void> {
  const paid = await getDb().select({ ref: subscriptions.providerSubscriptionId }).from(subscriptions)
    .innerJoin(users, eq(users.id, subscriptions.userId))
    .where(and(eq(users.sandboxId, sandboxId), eq(subscriptions.provider, "stripe"), isNotNull(subscriptions.providerSubscriptionId)));
  if (!paid.length) return;
  let provider;
  try {
    provider = getPaymentProvider();
  } catch {
    return; // payments not configured (local development)
  }
  for (const { ref } of paid) await provider.cancelSubscription(ref!).catch(() => {});
}

/** Deletes expired sandboxes (photos first, then rows) and old rate-limit counters. */
export async function cleanupExpiredSandboxes(limit = 50): Promise<number> {
  const db = getDb();
  const expired = await db.select({ id: sandboxes.id }).from(sandboxes).where(lt(sandboxes.expiresAt, new Date())).limit(limit);
  for (const { id } of expired) {
    await cancelPaidSubscriptions(id);
    await deleteImagesByPrefix(`sandbox/${id}/`);
    await db.delete(sandboxes).where(eq(sandboxes.id, id));
  }
  await pruneRateHits();
  return expired.length;
}
