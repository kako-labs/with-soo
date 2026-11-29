import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { schema } from "../src/server/db";
import { startTestDb } from "./helpers/db";

const blobs = vi.hoisted(() => new Map<string, unknown>());
vi.mock("@netlify/blobs", () => ({
  getStore: () => ({
    delete: async (key: string) => { blobs.delete(key); },
    list: async ({ prefix }: { prefix: string }) => ({ blobs: [...blobs.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, etag: "" })) }),
  }),
}));
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined) }) }));
vi.mock("@netlify/identity", () => ({ getUser: async () => null }));

const { startDemo, cleanupExpiredSandboxes } = await import("../src/server/demo");
const route = await import("../src/app/api/demo/route");
const view = await import("../src/app/api/demo/view/route");
const { getViewer } = await import("../src/server/auth");
const { loadStateFor } = await import("../src/server/reads");
const { isMember } = await import("../src/server/membership");
const { DEMO_COOKIE } = await import("../src/server/session");
const { sandboxes, users, attempts, reactions, messages, rateHits } = schema;

let harness: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(async () => {
  await harness.reset();
  jar.clear();
  blobs.clear();
});

const keepCookie = (res: Response) => {
  const set = res.headers.get("set-cookie") ?? "";
  const match = new RegExp(`${DEMO_COOKIE}=([^;]*)`).exec(set);
  if (match) {
    if (match[1]) jar.set(DEMO_COOKIE, decodeURIComponent(match[1]));
    else jar.delete(DEMO_COOKIE);
  }
  return res;
};
const start = (ip = "203.0.113.7") =>
  route.POST(new Request("http://test/api/demo", { method: "POST", headers: { "x-nf-client-connection-ip": ip } })).then(keepCookie);

test("startDemo clones the template history into a fresh guest fan", async () => {
  const demo = await startDemo();
  const { db } = harness;
  const mine = await db.select().from(attempts).where(eq(attempts.userId, demo.fanId));
  expect(mine).toHaveLength(4);
  const bowl2 = mine.find((a) => a.note.startsWith("Tried again"))!;
  const bowl1 = mine.find((a) => a.note.startsWith("No kimchi"))!;
  expect(bowl2.parentId).toBe(bowl1.id);
  expect(mine.every((a) => !a.id.startsWith("olivia"))).toBe(true);
  const notes = await db.select().from(reactions).where(inArray(reactions.attemptId, mine.map((a) => a.id)));
  expect(notes).toEqual([expect.objectContaining({ attemptId: bowl1.id, creatorId: demo.creatorId })]);
  expect(await db.select().from(messages).where(eq(messages.userId, demo.fanId))).toEqual([expect.objectContaining({ attemptId: bowl2.id })]);
  expect(await isMember(demo.fanId)).toBe(true);
  const [creator] = await db.select().from(users).where(eq(users.id, demo.creatorId));
  expect(creator).toMatchObject({ role: "creator", kind: "guest", sandboxId: demo.sandboxId });
  expect(bowl1.createdAt.getTime()).toBeLessThan(Date.now() - 8 * 86_400_000);
});

test("two demos are isolated", async () => {
  const one = await startDemo();
  const two = await startDemo();
  const fan = (d: typeof one) => ({ id: d.fanId, name: "Guest", role: "fan" as const, kind: "guest" as const, sandboxId: d.sandboxId });
  const seenByOne = (await loadStateFor(fan(one))).community.filter((p) => !p.sample);
  expect(seenByOne.length).toBeGreaterThan(0);
  expect(seenByOne.every((p) => p.userId === one.fanId)).toBe(true);
  const stateTwo = await loadStateFor(fan(two));
  expect(stateTwo.submissions).toHaveLength(4);
  expect(stateTwo.community.some((p) => p.userId === one.fanId)).toBe(false);
});

test("POST /api/demo signs the visitor in as the demo fan and the view switch reaches the studio", async () => {
  const res = await start();
  expect(res.status).toBe(303);
  expect(new URL(res.headers.get("location")!, "http://test").pathname).toBe("/");
  expect(await getViewer()).toMatchObject({ kind: "guest", role: "fan" });
  const form = new FormData();
  form.set("as", "creator");
  const switched = keepCookie(await view.POST(new Request("http://test/api/demo/view", { method: "POST", body: form })));
  expect(new URL(switched.headers.get("location")!, "http://test").pathname).toBe("/studio");
  expect(await getViewer()).toMatchObject({ kind: "guest", role: "creator" });
  const exit = keepCookie(await route.DELETE());
  expect(new URL(exit.headers.get("location")!, "http://test").pathname).toBe("/login");
  expect(await getViewer()).toBeNull();
});

test("a valid demo cookie is reused instead of creating a second sandbox", async () => {
  await start();
  await start();
  expect(await harness.db.select().from(sandboxes)).toHaveLength(1);
});

test("the 21st demo start from one IP within an hour goes back to /login with a friendly notice", async () => {
  for (let i = 0; i < 20; i++) {
    jar.clear();
    const res = await start("198.51.100.9");
    expect(new URL(res.headers.get("location")!, "http://test").pathname).toBe("/");
  }
  jar.clear();
  const busy = await start("198.51.100.9");
  expect(busy.status).toBe(303);
  expect(busy.headers.get("location")).toBe("/login?demo=busy");
  jar.clear();
  expect(new URL((await start("198.51.100.10")).headers.get("location")!, "http://test").pathname).toBe("/");
});

test("cleanup cancels a paid test subscription a demo visitor left behind", async () => {
  const { setPaymentProviderForTests } = await import("../src/server/payments/stripe");
  const cancelSubscription = vi.fn(async () => {});
  setPaymentProviderForTests({ createCheckout: vi.fn(), createPortal: vi.fn(), parseWebhook: vi.fn(), cancelSubscription });
  const old = await startDemo();
  const { db } = harness;
  await db.insert(schema.subscriptions).values({ id: "paid", userId: old.fanId, planId: "circle-monthly", provider: "stripe",
    providerSubscriptionId: "sub_guest", status: "active", currentPeriodEnd: new Date(Date.now() + 86_400_000) });
  await db.update(sandboxes).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(sandboxes.id, old.sandboxId));
  expect(await cleanupExpiredSandboxes()).toBe(1);
  expect(cancelSubscription).toHaveBeenCalledWith("sub_guest");
  setPaymentProviderForTests(null);
});

test("cleanup removes expired sandboxes and their photos but keeps live ones", async () => {
  const live = await startDemo();
  const old = await startDemo();
  const { db } = harness;
  await db.update(sandboxes).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(sandboxes.id, old.sandboxId));
  blobs.set(`sandbox/${old.sandboxId}/a.jpg`, 1);
  blobs.set(`sandbox/${live.sandboxId}/b.jpg`, 1);
  await db.insert(rateHits).values({ bucket: "demo:x", windowStart: new Date(Date.now() - 3 * 86_400_000), count: 1 });
  expect(await cleanupExpiredSandboxes()).toBe(1);
  expect((await db.select().from(sandboxes)).map((s) => s.id)).toEqual([live.sandboxId]);
  expect(await db.select().from(users).where(eq(users.id, old.fanId))).toHaveLength(0);
  expect([...blobs.keys()]).toEqual([`sandbox/${live.sandboxId}/b.jpg`]);
  expect(await db.select().from(rateHits)).toHaveLength(0);
});

test("starting a demo cleans up only a few expired sandboxes inline and leaves the rest to the daily job", async () => {
  const { db } = harness;
  for (let i = 0; i < 5; i++) {
    const old = await startDemo();
    await db.update(sandboxes).set({ expiresAt: new Date(Date.now() - 60_000) }).where(eq(sandboxes.id, old.sandboxId));
  }
  await start("198.51.100.9");
  const expired = (await db.select().from(sandboxes)).filter((s) => s.expiresAt.getTime() < Date.now());
  expect(expired).toHaveLength(2);
});
