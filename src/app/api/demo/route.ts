// POST /api/demo: start (or resume) a demo. DELETE /api/demo: leave the demo.
// A route (not a server function) so Netlify can rate-limit this path.
import { NextResponse } from "next/server";

/** Relative redirect: correct behind the Netlify proxy and in local `netlify dev`. */
const seeOther = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
import { getViewer } from "@/server/auth";
import { cleanupExpiredSandboxes, startDemo } from "@/server/demo";
import { hit } from "@/server/rate-limit";
import { DEMO_COOKIE, demoCookieOptions, signDemoCookie } from "@/server/session";

const clientIp = (req: Request) =>
  req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

export async function POST(req: Request) {
  const home = seeOther("/");
  const current = await getViewer();
  if (current?.kind === "guest") return home;
  // Many judges may share one office network: 20 starts per hour per IP, and a friendly page when exceeded.
  if (!(await hit(`demo:${clientIp(req)}`, 20, 3600))) return seeOther("/login?demo=busy");
  await cleanupExpiredSandboxes(20);
  const demo = await startDemo();
  home.cookies.set(DEMO_COOKIE, signDemoCookie({ sandboxId: demo.sandboxId, as: "fan" }), demoCookieOptions);
  return home;
}

export async function DELETE() {
  const res = seeOther("/login");
  res.cookies.set(DEMO_COOKIE, "", { ...demoCookieOptions, maxAge: 0 });
  return res;
}
