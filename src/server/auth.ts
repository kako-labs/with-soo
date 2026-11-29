// Who is using the app. Spec §7-1: a valid demo cookie first, then Netlify Identity,
// then (local development only) DEV_FAKE_IDENTITY. Everything else calls these functions.
import { randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { getUser } from "@netlify/identity";
import { getDb, schema } from "@/server/db";
import { DEMO_COOKIE, readDemoCookie } from "@/server/session";

const { users, sandboxes } = schema;

export interface Viewer {
  id: string;
  name: string;
  role: "fan" | "creator";
  kind: "real" | "guest";
  sandboxId: string | null;
}

export class NotSignedInError extends Error {
  constructor() {
    super("Not signed in");
    this.name = "NotSignedInError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Creator only") {
    super(message);
    this.name = "ForbiddenError";
  }
}

type UserRow = typeof users.$inferSelect;
const toViewer = (u: UserRow): Viewer => ({
  id: u.id, name: u.name, role: u.role, kind: u.kind === "guest" ? "guest" : "real", sandboxId: u.sandboxId,
});

async function demoViewer(raw: string | undefined): Promise<Viewer | null> {
  const session = readDemoCookie(raw);
  if (!session) return null;
  const [row] = await getDb()
    .select({ u: users })
    .from(users)
    .innerJoin(sandboxes, eq(sandboxes.id, users.sandboxId))
    .where(and(
      eq(users.sandboxId, session.sandboxId),
      eq(users.role, session.as === "creator" ? "creator" : "fan"),
      gt(sandboxes.expiresAt, new Date()),
    ))
    .limit(1);
  return row ? toViewer(row.u) : null;
}

async function upsertReal(identityId: string, email: string | null, name: string, creator: boolean): Promise<Viewer> {
  const role = creator ? "creator" : "fan";
  // Most requests come from a known, unchanged user: read instead of writing on every call.
  const [known] = await getDb().select().from(users).where(eq(users.identityId, identityId));
  if (known && known.role === role && known.email === email && known.name === name) return toViewer(known);
  const [row] = await getDb()
    .insert(users)
    .values({ id: randomUUID(), kind: "real", role, identityId, email, name })
    .onConflictDoUpdate({ target: users.identityId, set: { role, email, name } })
    .returning();
  return toViewer(row);
}

const localPart = (email: string | undefined) => (email ? email.split("@")[0] : "Friend");

export async function getViewer(): Promise<Viewer | null> {
  const jar = await cookies();
  const raw = jar.get(DEMO_COOKIE)?.value;
  if (raw) {
    const demo = await demoViewer(raw);
    if (demo) return demo;
    // Expired or tampered: clear it so the proxy stops treating the visitor as signed in.
    try {
      jar.delete(DEMO_COOKIE);
    } catch {
      // Cookies are read-only while rendering; the next server call or route clears it.
    }
  }

  const identity = await getUser().catch(() => null);
  if (identity) {
    const fullName = typeof identity.userMetadata?.full_name === "string" ? identity.userMetadata.full_name : undefined;
    return upsertReal(identity.id, identity.email ?? null, identity.name || fullName || localPart(identity.email),
      identity.roles?.includes("creator") ?? false);
  }

  const fake = process.env.DEV_FAKE_IDENTITY;
  if (fake && process.env.NODE_ENV !== "production") return upsertReal(`dev:${fake}`, fake, localPart(fake), false);
  return null;
}

export async function currentUser(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) throw new NotSignedInError();
  return viewer;
}

export async function requireCreator(): Promise<Viewer> {
  const viewer = await currentUser();
  if (viewer.role !== "creator") throw new ForbiddenError();
  return viewer;
}
