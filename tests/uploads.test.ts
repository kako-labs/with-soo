import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { schema } from "../src/server/db";
import type { Viewer } from "../src/server/auth";
import { startTestDb } from "./helpers/db";

const blobs = vi.hoisted(() => new Map<string, { data: ArrayBuffer; metadata: Record<string, unknown> }>());
vi.mock("@netlify/blobs", () => ({
  getStore: () => ({
    set: async (key: string, data: ArrayBuffer | Uint8Array, options?: { metadata?: Record<string, unknown> }) => {
      const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
      blobs.set(key, { data: bytes.slice().buffer, metadata: options?.metadata ?? {} });
    },
    getWithMetadata: async (key: string) => blobs.get(key) ?? null,
    delete: async (key: string) => { blobs.delete(key); },
    list: async ({ prefix }: { prefix: string }) => ({ blobs: [...blobs.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, etag: "" })) }),
  }),
}));
const session = vi.hoisted(() => ({ viewer: null as Viewer | null, lookups: 0 }));
vi.mock("../src/server/auth", async (original) => ({
  ...(await original<typeof import("../src/server/auth")>()),
  getViewer: async () => { session.lookups++; return session.viewer; },
}));

const upload = await import("../src/app/api/uploads/route");
const serve = await import("../src/app/api/uploads/[...key]/route");

const real = (id: string): Viewer => ({ id, name: id, role: "fan", kind: "real", sandboxId: null });
const guest = (sandbox: string): Viewer => ({ id: `${sandbox}-fan`, name: "Guest", role: "fan", kind: "guest", sandboxId: sandbox });
const later = () => new Date(Date.now() + 86_400_000);

let harness: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(async () => {
  await harness.reset();
  blobs.clear();
  const { db } = harness;
  await db.insert(schema.sandboxes).values([{ id: "A", expiresAt: later() }, { id: "B", expiresAt: later() }]);
  await db.insert(schema.users).values([
    { id: "alice", kind: "real", role: "fan", name: "alice", identityId: "i-a" },
    { id: "bob", kind: "real", role: "fan", name: "bob", identityId: "i-b" },
    { id: "carol", kind: "real", role: "fan", name: "carol", identityId: "i-c" },
    { id: "A-fan", kind: "guest", role: "fan", name: "Guest", sandboxId: "A" },
    { id: "B-fan", kind: "guest", role: "fan", name: "Guest", sandboxId: "B" },
  ]);
  await db.insert(schema.subscriptions).values(["alice", "bob"].map((userId) => ({
    id: "sub-" + userId, userId, planId: "circle-monthly", provider: "demo" as const, status: "active" as const, currentPeriodEnd: later(),
  })));
});

async function post(viewer: Viewer | null, file: File): Promise<Response> {
  session.viewer = viewer;
  const form = new FormData();
  form.set("file", file);
  return upload.POST(new Request("http://test/api/uploads", { method: "POST", body: form }));
}
async function get(viewer: Viewer | null, url: string): Promise<Response> {
  session.viewer = viewer;
  const key = url.slice("/api/uploads/".length).split("/");
  return serve.GET(new Request("http://test" + url), { params: Promise.resolve({ key }) });
}
const jpeg = (bytes = 10) => new File([new Uint8Array(bytes)], "p.jpg", { type: "image/jpeg" });
async function uploaded(viewer: Viewer) {
  const res = await post(viewer, jpeg());
  expect(res.status).toBe(200);
  return ((await res.json()) as { url: string }).url;
}
async function attemptWith(userId: string, url: string, visibility: "private" | "community", id = "att-" + userId) {
  await harness.db.insert(schema.attempts).values({ id, userId, challengeId: "comfort", title: "Bowl", visibility, imageKey: url.slice("/api/uploads/".length) });
  return id;
}

test("a private photo is 404 for another fan and 200 for its owner", async () => {
  const url = await uploaded(real("alice"));
  expect(url).toMatch(/^\/api\/uploads\/u\/alice\/[0-9a-f-]{36}\.jpg$/);
  await attemptWith("alice", url, "private");
  expect((await get(real("bob"), url)).status).toBe(404);
  expect((await get(null, url)).status).toBe(404);
  const own = await get(real("alice"), url);
  expect(own.status).toBe(200);
  expect(own.headers.get("cache-control")).toBe("private, no-store");
  expect(own.headers.get("content-type")).toBe("image/jpeg");
});

test("a public photo of a real fan is cacheable for everyone", async () => {
  const url = await uploaded(real("alice"));
  await attemptWith("alice", url, "community");
  const res = await get(null, url);
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
});

test("a lounge attachment is visible to members who can see the message", async () => {
  const url = await uploaded(real("alice"));
  const attemptId = await attemptWith("alice", url, "private");
  await harness.db.insert(schema.messages).values({ id: "m1", channel: "lounge", userId: "alice", text: "Look", attemptId });
  expect((await get(real("bob"), url)).status).toBe(200);
  expect((await get(real("carol"), url)).status).toBe(404);
});

test("a photo from sandbox A is 404 inside sandbox B and never publicly cached", async () => {
  const url = await uploaded(guest("A"));
  expect(url).toMatch(/^\/api\/uploads\/sandbox\/A\//);
  await attemptWith("A-fan", url, "community");
  expect((await get(guest("B"), url)).status).toBe(404);
  expect((await get(real("alice"), url)).status).toBe(404);
  const own = await get(guest("A"), url);
  expect(own.status).toBe(200);
  expect(own.headers.get("cache-control")).toBe("private, no-store");
});

test("a fresh upload is visible only to its uploader until it is posted", async () => {
  const url = await uploaded(real("alice"));
  expect((await get(real("alice"), url)).status).toBe(200);
  expect((await get(real("bob"), url)).status).toBe(404);
});

test("uploads over 4 MB are refused with 413, other types with 415, strangers with 401", async () => {
  expect((await post(real("alice"), jpeg(4 * 1024 * 1024 + 1))).status).toBe(413);
  expect((await post(real("alice"), new File([new Uint8Array(4)], "x.gif", { type: "image/gif" }))).status).toBe(415);
  expect((await post(null, jpeg())).status).toBe(401);
  expect(blobs.size).toBe(0);
});

test("a public photo is served without looking up who is asking", async () => {
  const url = await uploaded(real("alice"));
  await attemptWith("alice", url, "community");
  session.lookups = 0;
  expect((await get(real("bob"), url)).status).toBe(200);
  expect(session.lookups).toBe(0);
});

test("a creator's uploaded challenge cover is visible to fans", async () => {
  await harness.db.insert(schema.users).values({ id: "soo-real", kind: "real", role: "creator", name: "Soo", identityId: "i-soo" });
  const creator: Viewer = { id: "soo-real", name: "Soo", role: "creator", kind: "real", sandboxId: null };
  const url = await uploaded(creator);
  await harness.db.insert(schema.challenges).values({ id: "tea", creatorId: "soo-real", title: "Tea", short: "Tea", cover: url, status: "live" });
  const res = await get(real("bob"), url);
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
});

test("a challenge cover that points at someone else's photo does not expose it", async () => {
  const url = await uploaded(real("alice"));
  await attemptWith("alice", url, "private");
  await harness.db.insert(schema.users).values({ id: "soo-real", kind: "real", role: "creator", name: "Soo", identityId: "i-soo" });
  await harness.db.insert(schema.challenges).values({ id: "steal", creatorId: "soo-real", title: "T", short: "T", cover: url, status: "live" });
  expect((await get(real("bob"), url)).status).toBe(404);
});

test("a demo Soo's cover is visible inside that sandbox only and never publicly cached", async () => {
  await harness.db.insert(schema.users).values({ id: "A-soo", kind: "guest", role: "creator", name: "Soo", sandboxId: "A" });
  const url = await uploaded({ id: "A-soo", name: "Soo", role: "creator", kind: "guest", sandboxId: "A" });
  await harness.db.insert(schema.challenges).values({ id: "a-tea", creatorId: "A-soo", title: "Tea", short: "Tea", cover: url, status: "live" });
  const mine = await get(guest("A"), url);
  expect(mine.status).toBe(200);
  expect(mine.headers.get("cache-control")).toBe("private, no-store");
  expect((await get(guest("B"), url)).status).toBe(404);
  expect((await get(real("bob"), url)).status).toBe(404);
});
