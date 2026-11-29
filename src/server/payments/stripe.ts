// Stripe (test mode) implementation of the payment provider.
import Stripe from "stripe";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { Viewer } from "@/server/auth";
import type { PaymentEvent, PaymentProvider } from "./provider";

const siteUrl = () => process.env.URL || "http://localhost:8888";

const STATUS: Record<string, PaymentEvent["status"]> = {
  active: "active", trialing: "trialing", past_due: "past_due", unpaid: "past_due", canceled: "canceled",
  incomplete: "incomplete", incomplete_expired: "canceled", paused: "canceled",
};

type Sub = { id: string; customer: string | { id: string }; status: string; cancel_at_period_end?: boolean;
  metadata?: Record<string, string>; current_period_end?: number; items?: { data?: { current_period_end?: number }[] } };
const idOf = (value: unknown): string | null =>
  typeof value === "string" ? value : value && typeof value === "object" && "id" in value ? String((value as { id: unknown }).id) : null;
const periodEnd = (sub: Sub): Date | null => {
  const seconds = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end;
  return seconds ? new Date(seconds * 1000) : null;
};

export class StripeProvider implements PaymentProvider {
  constructor(private readonly stripe: Stripe) {}

  async createCheckout(user: Viewer, planId: string): Promise<string> {
    const price = process.env.STRIPE_PRICE_CIRCLE;
    if (!price || planId !== "circle-monthly") throw new Error("This plan is not available");
    const [existing] = await getDb().select({ customer: schema.subscriptions.providerCustomerId }).from(schema.subscriptions)
      .where(and(eq(schema.subscriptions.userId, user.id), isNotNull(schema.subscriptions.providerCustomerId))).limit(1);
    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: user.id,
      subscription_data: { metadata: { userId: user.id } },
      ...(existing?.customer ? { customer: existing.customer } : {}),
      success_url: `${siteUrl()}/circle?joined=1`,
      cancel_url: `${siteUrl()}/circle`,
    });
    if (!session.url) throw new Error("Checkout could not be started");
    return session.url;
  }

  async createPortal(userId: string): Promise<string> {
    const [row] = await getDb().select({ customer: schema.subscriptions.providerCustomerId }).from(schema.subscriptions)
      .where(and(eq(schema.subscriptions.userId, userId), eq(schema.subscriptions.provider, "stripe"), isNotNull(schema.subscriptions.providerCustomerId)))
      .limit(1);
    if (!row?.customer) throw new Error("No billing account");
    const portal = await this.stripe.billingPortal.sessions.create({ customer: row.customer, return_url: `${siteUrl()}/circle` });
    return portal.url;
  }

  async cancelSubscription(subscriptionId: string): Promise<void> {
    await this.stripe.subscriptions.cancel(subscriptionId);
  }

  async parseWebhook(rawBody: string, signature: string | null): Promise<PaymentEvent | null> {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret || !signature) throw new Error("Missing webhook signature");
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, secret);
    const base = { id: event.id, type: event.type, createdAt: new Date(event.created * 1000), cancelAtPeriodEnd: false };
    const object = event.data.object as unknown as Record<string, unknown>;
    switch (event.type) {
      case "checkout.session.completed": {
        if (object.mode !== "subscription") return null;
        // Only a settled checkout turns membership on; anything else waits for the subscription events.
        const paid = object.payment_status === "paid" || object.payment_status === "no_payment_required";
        return { ...base, userId: (object.client_reference_id as string | null) ?? null, customerId: idOf(object.customer),
          subscriptionId: idOf(object.subscription), status: paid ? "active" : null, currentPeriodEnd: null };
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = object as unknown as Sub;
        return { ...base, userId: sub.metadata?.userId ?? null, customerId: idOf(sub.customer), subscriptionId: sub.id,
          status: event.type === "customer.subscription.deleted" ? "canceled" : STATUS[sub.status] ?? "incomplete",
          currentPeriodEnd: periodEnd(sub), cancelAtPeriodEnd: !!sub.cancel_at_period_end };
      }
      case "invoice.payment_failed": {
        const invoice = object as { parent?: { subscription_details?: { subscription?: unknown } }; subscription?: unknown };
        const subscriptionId = idOf(invoice.parent?.subscription_details?.subscription ?? invoice.subscription);
        return subscriptionId ? { ...base, userId: null, customerId: null, subscriptionId, status: "past_due", currentPeriodEnd: null } : null;
      }
      default:
        return null;
    }
  }
}

let override: PaymentProvider | null = null;
let instance: PaymentProvider | null = null;

export function getPaymentProvider(): PaymentProvider {
  if (override) return override;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Payments are not configured");
  instance ??= new StripeProvider(new Stripe(key));
  return instance;
}

export function setPaymentProviderForTests(provider: PaymentProvider | null): void {
  override = provider;
  instance = null;
}
