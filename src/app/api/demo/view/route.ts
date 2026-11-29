// POST /api/demo/view (form or JSON { as: "fan" | "creator" }): switch sides inside the same demo.
import { NextResponse } from "next/server";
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
  if (!side || viewer?.kind !== "guest" || !viewer.sandboxId) return NextResponse.redirect(new URL("/login", req.url), 303);
  const res = NextResponse.redirect(new URL(side === "creator" ? "/studio" : "/", req.url), 303);
  res.cookies.set(DEMO_COOKIE, signDemoCookie({ sandboxId: viewer.sandboxId, as: side }), demoCookieOptions);
  return res;
}
