// GET /api/health — uptime checks. The plain check never touches the database
// (every DB query keeps it awake; Free plan: 48 awake hours/month).
// GET /api/health?deep=1 with header x-health-token also checks the database and Blobs.
import { timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { getStore } from "@netlify/blobs";
import { getDb } from "@/server/db";

const headers = { "Cache-Control": "no-store" };

function tokenOk(req: Request): boolean {
  const expected = process.env.HEALTH_TOKEN;
  const given = req.headers.get("x-health-token") ?? "";
  return !!expected && given.length === expected.length && timingSafeEqual(Buffer.from(given), Buffer.from(expected));
}

async function check(run: () => Promise<unknown>): Promise<"ok" | "fail"> {
  try {
    await run();
    return "ok";
  } catch {
    return "fail";
  }
}

export async function GET(req: Request) {
  const base = { version: process.env.COMMIT_REF ?? "dev", time: new Date().toISOString() };
  if (new URL(req.url).searchParams.get("deep") !== "1") return Response.json({ ok: true, ...base }, { headers });
  if (!tokenOk(req)) return new Response("Unauthorized", { status: 401, headers });
  const checks = {
    database: await check(() => getDb().execute(sql`select 1`)),
    blobs: await check(() => getStore({ name: process.env.UPLOADS_STORE || "uploads-preview" }).list({ prefix: "health/" })),
  };
  const failed = Object.entries(checks).filter(([, v]) => v === "fail").map(([k]) => k);
  return Response.json({ ok: failed.length === 0, ...base, checks, failed }, { status: failed.length ? 503 : 200, headers });
}
