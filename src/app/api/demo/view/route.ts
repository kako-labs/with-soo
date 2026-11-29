// POST /api/demo/view (form or JSON { as: "fan" | "creator" }): switch sides inside the same demo.
import { NextResponse } from "next/server";

/** Relative redirect: correct behind the Netlify proxy and in local `netlify dev`. */
const seeOther = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
import { getViewer } from "@/server/auth";
import { DEMO_COOKIE, demoCookieOptions, signDemoCookie } from "@/server/session";

async function requestedSide(req: Request): Promise<"fan" | "creator" | null> {
  const type = req.headers.get("content-type") ?? "";
  const value = type.includes("application/json")
    ? ((await req.json().catch(() => ({}))) as { as?: unknown }).as
    : (await req.formData().catch(() => null))?.get("as");
  return value === "fan" || value === "creator" ? value : null;
}

export async function POST(req: Request) {
  const side = await requestedSide(req);
  const viewer = await getViewer();
  if (!side || viewer?.kind !== "guest" || !viewer.sandboxId) return seeOther("/login");
  const res = seeOther(side === "creator" ? "/studio" : "/");
  res.cookies.set(DEMO_COOKIE, signDemoCookie({ sandboxId: viewer.sandboxId, as: side }), demoCookieOptions);
  return res;
}
