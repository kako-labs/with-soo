import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { setDbForTests, type Db } from "../src/server/db";
import { startTestDb } from "./helpers/db";

const blobs = vi.hoisted(() => ({ fail: false }));
vi.mock("@netlify/blobs", () => ({
  getStore: () => ({ list: async () => { if (blobs.fail) throw new Error("blobs down"); return { blobs: [] }; } }),
}));
const route = await import("../src/app/api/health/route");

let harness: Awaited<ReturnType<typeof startTestDb>>;
beforeAll(async () => { harness = await startTestDb(); });
afterAll(async () => harness.stop());
beforeEach(() => {
  setDbForTests(harness.db);
  blobs.fail = false;
  vi.stubEnv("HEALTH_TOKEN", "t0ken");
});

const get = (query = "", token?: string) =>
  route.GET(new Request(`http://test/api/health${query}`, { headers: token ? { "x-health-token": token } : {} }));

test("shallow health never touches the database", async () => {
  setDbForTests({ execute: () => { throw new Error("database touched"); } } as unknown as Db);
  const res = await get();
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ ok: true });
  expect(res.headers.get("cache-control")).toBe("no-store");
});

test("deep health requires the token", async () => {
  expect((await get("?deep=1")).status).toBe(401);
  expect((await get("?deep=1", "wrong")).status).toBe(401);
  const res = await get("?deep=1", "t0ken");
  expect(res.status).toBe(200);
  expect(await res.json()).toMatchObject({ ok: true, checks: { database: "ok", blobs: "ok" } });
});

test("deep health reports a failed database as 503", async () => {
  setDbForTests({ execute: async () => { throw new Error("db down"); } } as unknown as Db);
  blobs.fail = true;
  const res = await get("?deep=1", "t0ken");
  expect(res.status).toBe(503);
  expect(await res.json()).toMatchObject({ ok: false, failed: ["database", "blobs"] });
});
