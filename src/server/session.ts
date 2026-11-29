// Signed demo-session cookie: which sandbox a visitor is exploring and which side they view.
import { createHmac, timingSafeEqual } from "node:crypto";

export const DEMO_COOKIE = "withsoo_demo";
export const DEMO_TTL_MS = 24 * 60 * 60 * 1000;

export interface DemoSession {
  sandboxId: string;
  as: "fan" | "creator";
}

function secret(): string {
  const value = process.env.DEMO_SESSION_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("DEMO_SESSION_SECRET is not set");
  return "with-soo-local-dev-only";
}

const mac = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function signDemoCookie(session: DemoSession): string {
  const payload = Buffer.from(JSON.stringify({ s: session.sandboxId, a: session.as })).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

export function readDemoCookie(raw: string | undefined): DemoSession | null {
  if (!raw) return null;
  const [payload, signature] = raw.split(".");
  if (!payload || !signature) return null;
  let expected: Buffer;
  try {
    expected = Buffer.from(mac(payload));
  } catch {
    return null;
  }
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { s?: unknown; a?: unknown };
    if (typeof data.s !== "string" || (data.a !== "fan" && data.a !== "creator")) return null;
    return { sandboxId: data.s, as: data.a };
  } catch {
    return null;
  }
}

export const demoCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: DEMO_TTL_MS / 1000,
};
