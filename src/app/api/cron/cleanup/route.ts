// POST /api/cron/cleanup — called once a day by the `cleanup` scheduled function.
// Removes expired demo sandboxes (rows + photos) and old rate-limit counters.
import { timingSafeEqual } from "node:crypto";
import { cleanupExpiredSandboxes } from "@/server/demo";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!secret || given.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(given), Buffer.from(secret));
}

export async function POST(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json({ removed: await cleanupExpiredSandboxes(50) });
}
