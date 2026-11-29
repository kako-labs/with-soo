// POST /api/demo: start (or resume) a demo. DELETE /api/demo: leave the demo.
// A route (not a server function) so Netlify can rate-limit this path.
import { seeOther } from "@/app/api/see-other";
import { getViewer } from "@/server/auth";
import { cleanupExpiredSandboxes, startDemo } from "@/server/demo";
import { hit } from "@/server/rate-limit";
import { DEMO_COOKIE, demoCookieOptions, signDemoCookie } from "@/server/session";

const INLINE_CLEANUP = 3;

const clientIp = (req: Request) =>
  req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

export async function POST(req: Request) {
  const home = seeOther("/");
  const current = await getViewer();
  if (current?.kind === "guest") return home;
  // Many judges may share one office network: 20 starts per hour per IP, and a friendly page when exceeded.
  if (!(await hit(`demo:${clientIp(req)}`, 20, 3600))) return seeOther("/login?demo=busy");
  // A few per start keeps this request fast; the daily cleanup job removes the rest.
  await cleanupExpiredSandboxes(INLINE_CLEANUP);
  const demo = await startDemo();
  home.cookies.set(DEMO_COOKIE, signDemoCookie({ sandboxId: demo.sandboxId, as: "fan" }), demoCookieOptions);
  return home;
}

export async function DELETE() {
  const res = seeOther("/login");
  res.cookies.set(DEMO_COOKIE, "", { ...demoCookieOptions, maxAge: 0 });
  return res;
}
