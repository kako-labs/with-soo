import Stripe from "stripe";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { schema } from "../src/server/db";
import type { Viewer } from "../src/server/auth";
import { startTestDb } from "./helpers/db";

const session = vi.hoisted(() => ({ viewer: null as Viewer | null }));
vi.mock("../src/server/auth", async (original) => {
  const real = await original<typeof import("../src/server/auth")>();
  return { ...real, getViewer: async () => session.viewer, currentUser: async () => {
    if (!session.viewer) throw new real.NotSignedInError();
    return session.viewer;
  } };
});

const { setPaymentProviderForTests, StripeProvider } = await import("../src/server/payments/stripe");
const { isMember } = await import("../src/server/membership");
const webhook = await import("../src/app/api/webhooks/stripe/route");
const actions = await import("../src/server/actions");

const SECRET = "whsec_test_secret";
const stripe = new Stripe("sk_test_dummy");
let harness: Awaited<ReturnType<typeof startTestDb>>;
const later = (days: number) => Math.floor(Date.now() / 1000) + days * 86_400;

beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(async () => {
  await harness.reset();
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_dummy");
  setPaymentProviderForTests(null);
  await harness.db.insert(schema.users).values({ id: "fan", kind: "real", role: "fan", name: "Fan", identityId: "i-fan" });
});

let seq = 0;
function event(type: string, object: Record<string, unknown>, created = Math.floor(Date.now() / 1000)) {
  return { id: `evt_${++seq}`, object: "event", type, created, data: { object } };
}
async function deliver(evt: object, secret = SECRET): Promise<Response> {
  const payload = JSON.stringify(evt);
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return webhook.POST(new Request("http://test/api/webhooks/stripe", { method: "POST", body: payload, headers: { "stripe-signature": signature } }));
}
const subscription = (status: string, extra: Record<string, unknown> = {}) => ({
  id: "sub_1", object: "subscription", customer: "cus_1", status, cancel_at_period_end: false,
  metadata: { userId: "fan" }, items: { data: [{ current_period_end: later(30) }] }, ...extra,
});
const checkoutDone = { id: "cs_1", object: "checkout.session", mode: "subscription", payment_status: "paid", client_reference_id: "fan", customer: "cus_1", subscription: "sub_1" };

test("checkout.session.completed makes the fan a member", async () => {
  expect(await isMember("fan")).toBe(false);
  expect((await deliver(event("checkout.session.completed", checkoutDone))).status).toBe(200);
  expect(await isMember("fan")).toBe(true);
});

test("a duplicated event is applied once", async () => {
  const evt = event("checkout.session.completed", checkoutDone);
  await deliver(evt);
  await deliver(evt);
  expect(await harness.db.select().from(schema.subscriptions).where(eq(schema.subscriptions.userId, "fan"))).toHaveLength(1);
  expect(await harness.db.select().from(schema.paymentEvents)).toHaveLength(1);
});

test("subscription.updated arriving before checkout.completed still ends active", async () => {
  const now = Math.floor(Date.now() / 1000);
  await deliver(event("customer.subscription.updated", subscription("active"), now));
  await deliver(event("checkout.session.completed", checkoutDone, now - 5));
  const [row] = await harness.db.select().from(schema.subscriptions).where(eq(schema.subscriptions.userId, "fan"));
  expect(row).toMatchObject({ status: "active", provider: "stripe", providerSubscriptionId: "sub_1", providerCustomerId: "cus_1" });
  expect(row.currentPeriodEnd.getTime()).toBeGreaterThan(Date.now() + 29 * 86_400_000);
  expect(await isMember("fan")).toBe(true);
});

test("an older event never overwrites a newer state", async () => {
  const now = Math.floor(Date.now() / 1000);
  await deliver(event("customer.subscription.deleted", subscription("canceled"), now));
  await deliver(event("customer.subscription.updated", subscription("active"), now - 60));
  expect(await isMember("fan")).toBe(false);
});

test("subscription.deleted ends membership", async () => {
  await deliver(event("checkout.session.completed", checkoutDone));
  await deliver(event("customer.subscription.deleted", subscription("canceled")));
  expect(await isMember("fan")).toBe(false);
});

test("a bad signature is rejected with 400", async () => {
  const res = await deliver(event("checkout.session.completed", checkoutDone), "whsec_wrong");
  expect(res.status).toBe(400);
  expect(await isMember("fan")).toBe(false);
});

test("a guest leaving a demo subscription and joining again gets a Checkout URL", async () => {
  const { db } = harness;
  await db.insert(schema.sandboxes).values({ id: "sb", expiresAt: new Date(Date.now() + 86_400_000) });
  await db.insert(schema.users).values({ id: "g", kind: "guest", role: "fan", name: "Guest", sandboxId: "sb" });
  await db.insert(schema.subscriptions).values({ id: "s-g", userId: "g", planId: "circle-monthly", provider: "demo", status: "active", currentPeriodEnd: new Date(Date.now() + 86_400_000) });
  const createCheckout = vi.fn(async () => "https://checkout.stripe.test/c/1");
  setPaymentProviderForTests({ createCheckout, createPortal: vi.fn(), parseWebhook: vi.fn(), cancelSubscription: vi.fn() });
  session.viewer = { id: "g", name: "Guest", role: "fan", kind: "guest", sandboxId: "sb" };
  expect(await actions.joinCircle()).toEqual({ redirect: null });
  expect(await actions.leaveCircle()).toEqual({ redirect: null });
  expect(await isMember("g")).toBe(false);
  expect(await actions.joinCircle()).toEqual({ redirect: "https://checkout.stripe.test/c/1" });
  expect(createCheckout).toHaveBeenCalledWith(expect.objectContaining({ id: "g" }), "circle-monthly");
});

test("a Stripe member leaving is sent to the billing portal", async () => {
  await deliver(event("checkout.session.completed", checkoutDone));
  const createPortal = vi.fn(async () => "https://billing.stripe.test/p/1");
  setPaymentProviderForTests({ createCheckout: vi.fn(), createPortal, parseWebhook: vi.fn(), cancelSubscription: vi.fn() });
  session.viewer = { id: "fan", name: "Fan", role: "fan", kind: "real", sandboxId: null };
  expect(await actions.leaveCircle()).toEqual({ redirect: "https://billing.stripe.test/p/1" });
  expect(createPortal).toHaveBeenCalledWith("fan");
});

test("the real provider builds a subscription checkout for the viewer", async () => {
  const create = vi.fn(async () => ({ url: "https://checkout.stripe.test/c/2" }));
  const provider = new StripeProvider({ checkout: { sessions: { create } } } as unknown as Stripe);
  vi.stubEnv("STRIPE_PRICE_CIRCLE", "price_123");
  vi.stubEnv("URL", "https://with-soo.netlify.app");
  const url = await provider.createCheckout({ id: "fan", name: "Fan", role: "fan", kind: "real", sandboxId: null }, "circle-monthly");
  expect(url).toBe("https://checkout.stripe.test/c/2");
  expect(create).toHaveBeenCalledWith(expect.objectContaining({
    mode: "subscription", client_reference_id: "fan", line_items: [{ price: "price_123", quantity: 1 }],
    subscription_data: { metadata: { userId: "fan" } }, success_url: "https://with-soo.netlify.app/circle?joined=1",
  }));
});

test("an unpaid checkout does not grant membership", async () => {
  await deliver(event("checkout.session.completed", { ...checkoutDone, payment_status: "unpaid" }));
  expect(await isMember("fan")).toBe(false);
  await deliver(event("checkout.session.completed", { ...checkoutDone, id: "cs_2", payment_status: "paid" }));
  expect(await isMember("fan")).toBe(true);
});

test("an event that fails to apply is processed again when the provider retries it", async () => {
  const evt = event("checkout.session.completed", checkoutDone);
  const insert = vi.spyOn(harness.db, "insert").mockImplementationOnce(() => { throw new Error("database unavailable"); });
  await expect(deliver(evt)).rejects.toThrow();
  insert.mockRestore();
  expect(await harness.db.select().from(schema.paymentEvents)).toHaveLength(0);
  expect((await deliver(evt)).status).toBe(200);
  expect(await isMember("fan")).toBe(true);
});

test("an event for a user who no longer exists is acknowledged and skipped", async () => {
  const res = await deliver(event("customer.subscription.updated", subscription("active", { id: "sub_gone", metadata: { userId: "deleted-guest" } })));
  expect(res.status).toBe(200);
  expect(await harness.db.select().from(schema.subscriptions).where(eq(schema.subscriptions.providerSubscriptionId, "sub_gone"))).toHaveLength(0);
  expect(await harness.db.select().from(schema.paymentEvents)).toHaveLength(1);
});

test("two first events for the same new subscription arriving together keep the newer one", async () => {
  const now = Math.floor(Date.now() / 1000);
  for (let i = 0; i < 8; i++) {
    const subId = `sub_race_${i}`;
    const userId = `racer-${i}`;
    await harness.db.insert(schema.users).values({ id: userId, kind: "real", role: "fan", name: "R", identityId: `i-r-${i}` });
    const checkout = event("checkout.session.completed", { ...checkoutDone, id: `cs_r_${i}`, client_reference_id: userId, subscription: subId }, now - 5);
    const updated = event("customer.subscription.updated",
      subscription("active", { id: subId, metadata: { userId }, cancel_at_period_end: true, items: { data: [{ current_period_end: now + 10 * 86_400 }] } }), now);
    await Promise.all([deliver(checkout), deliver(updated)]);
    const [row] = await harness.db.select().from(schema.subscriptions).where(eq(schema.subscriptions.providerSubscriptionId, subId));
    expect(row.cancelAtPeriodEnd).toBe(true);
    expect(Math.round((row.currentPeriodEnd.getTime() / 1000 - now) / 86_400)).toBe(10);
  }
});
