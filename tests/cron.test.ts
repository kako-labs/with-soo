import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { startTestDb } from "./helpers/db";

vi.mock("@netlify/blobs", () => ({ getStore: () => ({ list: async () => ({ blobs: [] }), delete: async () => {} }) }));
const route = await import("../src/app/api/cron/cleanup/route");

let harness: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(() => vi.stubEnv("CRON_SECRET", "s3cret"));

const call = (token?: string) => route.POST(new Request("http://test/api/cron/cleanup", {
  method: "POST", headers: token ? { authorization: `Bearer ${token}` } : {},
}));

test("the cleanup endpoint refuses callers without the cron secret", async () => {
  expect((await call()).status).toBe(401);
  expect((await call("wrong")).status).toBe(401);
});

test("the cleanup endpoint runs the sandbox cleanup with the cron secret", async () => {
  const res = await call("s3cret");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ removed: 0 });
});

test("the cleanup endpoint is closed when no secret is configured", async () => {
  vi.stubEnv("CRON_SECRET", "");
  expect((await call("")).status).toBe(401);
});
