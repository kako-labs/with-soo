// Payment provider boundary (spec §7-3). Stripe test mode today; Extriver's PG after
// the hackathon plugs in behind the same interface.
import type { Viewer } from "@/server/auth";

export interface PaymentEvent {
  id: string;
  type: string;
  /** When the provider created the event; older events never overwrite newer state. */
  createdAt: Date;
  userId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  status: "active" | "trialing" | "past_due" | "canceled" | "incomplete" | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
}

export interface PaymentProvider {
  /** Hosted checkout page URL for the plan. */
  createCheckout(user: Viewer, planId: string): Promise<string>;
  /** Billing portal URL where the user manages or cancels their subscription. */
  createPortal(userId: string): Promise<string>;
  /** Cancels a subscription immediately (used when a demo sandbox that paid in test mode expires). */
  cancelSubscription(subscriptionId: string): Promise<void>;
  /** Verifies and normalizes a webhook; null for events we do not use. Throws on a bad signature. */
  parseWebhook(rawBody: string, signature: string | null): Promise<PaymentEvent | null>;
}
