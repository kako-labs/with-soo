import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { schema } from "../src/server/db";
import { startTestDb } from "./helpers/db";

const jar = vi.hoisted(() => new Map<string, string>());
const identity = vi.hoisted(() => ({ user: null as null | { id: string; email?: string; name?: string; roles?: string[] } }));
const deleted = vi.hoisted(() => [] as string[]);
vi.mock("next/headers", () => ({ cookies: async () => ({
  get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
  delete: (name: string) => { deleted.push(name); jar.delete(name); },
}) }));
vi.mock("@netlify/identity", () => ({ getUser: async () => identity.user }));

const { getViewer, currentUser, NotSignedInError } = await import("../src/server/auth");
const { signDemoCookie, DEMO_COOKIE } = await import("../src/server/session");

let harness: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(async () => {
  await harness.reset();
  jar.clear();
  identity.user = null;
  vi.unstubAllEnvs();
});

async function makeSandbox(id: string, expiresAt: Date) {
  const { db } = harness;
  await db.insert(schema.sandboxes).values({ id, expiresAt });
  await db.insert(schema.users).values([
    { id: `${id}-fan`, kind: "guest", role: "fan", name: "Guest", sandboxId: id },
    { id: `${id}-soo`, kind: "guest", role: "creator", name: "Soo (demo)", sandboxId: id },
  ]);
}

test("a tampered demo cookie is ignored", async () => {
  await makeSandbox("sb", new Date(Date.now() + 3_600_000));
  const cookie = signDemoCookie({ sandboxId: "sb", as: "fan" });
  jar.set(DEMO_COOKIE, cookie.slice(0, -2) + (cookie.endsWith("AA") ? "BB" : "AA"));
  expect(await getViewer()).toBeNull();
});

test("expired sandbox cookie resolves to no viewer", async () => {
  await makeSandbox("old", new Date(Date.now() - 60_000));
  jar.set(DEMO_COOKIE, signDemoCookie({ sandboxId: "old", as: "fan" }));
  expect(await getViewer()).toBeNull();
  jar.set(DEMO_COOKIE, signDemoCookie({ sandboxId: "gone", as: "fan" }));
  expect(await getViewer()).toBeNull();
});

test("the demo cookie wins over a signed-in Identity user, and clearing it returns the real account", async () => {
  await makeSandbox("sb", new Date(Date.now() + 3_600_000));
  identity.user = { id: "id-1", email: "judge@example.com", name: "Judge" };
  jar.set(DEMO_COOKIE, signDemoCookie({ sandboxId: "sb", as: "creator" }));
  expect(await getViewer()).toMatchObject({ id: "sb-soo", kind: "guest", role: "creator", sandboxId: "sb" });
  jar.delete(DEMO_COOKIE);
  expect(await getViewer()).toMatchObject({ kind: "real", role: "fan", name: "Judge", sandboxId: null });
});

test("an Identity user is created once and gets creator only with the creator role", async () => {
  identity.user = { id: "id-2", email: "fan@example.com" };
  const first = await getViewer();
  const again = await getViewer();
  expect(again?.id).toBe(first?.id);
  expect(first).toMatchObject({ role: "fan", name: "fan" });
  identity.user = { id: "id-2", email: "fan@example.com", roles: ["creator"] };
  expect(await getViewer()).toMatchObject({ id: first?.id, role: "creator" });
  expect(await harness.db.select().from(schema.users).where(eq(schema.users.identityId, "id-2"))).toHaveLength(1);
});

test("DEV_FAKE_IDENTITY is ignored in production", async () => {
  vi.stubEnv("DEV_FAKE_IDENTITY", "dev@example.com");
  vi.stubEnv("NODE_ENV", "development");
  expect(await getViewer()).toMatchObject({ kind: "real", name: "dev" });
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DEMO_SESSION_SECRET", "prod-secret");
  expect(await getViewer()).toBeNull();
});

test("currentUser throws NotSignedInError when nobody is signed in", async () => {
  await expect(currentUser()).rejects.toBeInstanceOf(NotSignedInError);
  await expect(currentUser()).rejects.toThrow("Not signed in");
});

test("a demo cookie whose sandbox is gone is cleared, so the next visit is not treated as signed in", async () => {
  deleted.length = 0;
  jar.set(DEMO_COOKIE, signDemoCookie({ sandboxId: "vanished", as: "fan" }));
  expect(await getViewer()).toBeNull();
  expect(deleted).toEqual([DEMO_COOKIE]);
});

test("an unchanged Identity user is not written again on every request", async () => {
  identity.user = { id: "id-9", email: "same@example.com", name: "Same" };
  await getViewer();
  const insert = vi.spyOn(harness.db, "insert");
  await getViewer();
  expect(insert).not.toHaveBeenCalled();
  insert.mockRestore();
  identity.user = { id: "id-9", email: "same@example.com", name: "Renamed" };
  expect(await getViewer()).toMatchObject({ name: "Renamed" });
});
