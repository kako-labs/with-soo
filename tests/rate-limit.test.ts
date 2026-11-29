import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { schema } from "../src/server/db";
import type { Viewer } from "../src/server/auth";
import { startTestDb } from "./helpers/db";

const session = vi.hoisted(() => ({ viewer: null as Viewer | null }));
vi.mock("../src/server/auth", async (original) => {
  const real = await original<typeof import("../src/server/auth")>();
  return { ...real, getViewer: async () => session.viewer, currentUser: async () => session.viewer!, requireCreator: async () => session.viewer! };
});
vi.mock("@netlify/blobs", () => ({ getStore: () => ({ set: async () => {} }) }));

const actions = await import("../src/server/actions");
const upload = await import("../src/app/api/uploads/route");

let harness: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(async () => {
  await harness.reset();
  vi.useRealTimers();
  await harness.db.insert(schema.users).values({ id: "fan", kind: "real", role: "fan", name: "Fan", identityId: "i-fan" });
  session.viewer = { id: "fan", name: "Fan", role: "fan", kind: "real", sandboxId: null };
});

test("the 31st write in a minute is refused, the next window is allowed", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-01T00:00:05Z") });
  for (let i = 0; i < 30; i++) await actions.toggleLike("w2231521");
  await expect(actions.toggleLike("w2231521")).rejects.toThrow("Too many requests");
  vi.setSystemTime(new Date("2026-12-01T00:01:05Z"));
  await expect(actions.toggleLike("w2231521")).resolves.toBeTypeOf("boolean");
});

test("the 21st upload in ten minutes is refused with 429", async () => {
  const send = () => {
    const form = new FormData();
    form.set("file", new File([new Uint8Array(8)], "p.jpg", { type: "image/jpeg" }));
    return upload.POST(new Request("http://test/api/uploads", { method: "POST", body: form }));
  };
  for (let i = 0; i < 20; i++) expect((await send()).status).toBe(200);
  expect((await send()).status).toBe(429);
});
