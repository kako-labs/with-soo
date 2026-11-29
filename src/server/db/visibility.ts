// Who can see whose rows. Two separate worlds (spec §6-1, tightened in the build ledger):
// - a demo visitor sees sample personas and their own sandbox only;
// - a signed-in user sees real users and sample personas.
// The template user (demo source) is never visible. SHOW_PERSONAS=false hides samples.
import { and, eq, inArray, ne, or, type SQL, type SQLWrapper } from "drizzle-orm";
import type { Viewer } from "@/server/auth";
import { schema } from "@/server/db";

const { users } = schema;

/** The author columns of `users` or an alias of it. */
type AuthorColumns = { kind: SQLWrapper; sandboxId: SQLWrapper };

const showPersonas = () => process.env.SHOW_PERSONAS !== "false";

/** Condition on `users` (joined as the row's author) for rows the viewer may see. */
export function visibleAuthor(viewer: Viewer, author: AuthorColumns = users): SQL {
  const personas = showPersonas() ? [eq(author.kind, "persona")] : [];
  if (viewer.kind === "guest" && viewer.sandboxId) {
    return or(...personas, eq(author.sandboxId, viewer.sandboxId))!;
  }
  return and(ne(author.kind, "template"), inArray(author.kind, showPersonas() ? ["real", "persona"] : ["real"]))!;
}

/** Operational numbers count real users only. */
export function realOnly(author: AuthorColumns = users): SQL {
  return eq(author.kind, "real");
}

export interface NoteCandidate {
  creatorId: string;
  creatorKind: string;
  creatorSandboxId: string | null;
  text: string;
}

/** One note per photo on screen: the viewer's own demo Soo > a real creator > the sample Soo. */
export function pickNote(notes: NoteCandidate[], viewer: Viewer): string | undefined {
  const rank = (n: NoteCandidate) =>
    viewer.sandboxId && n.creatorSandboxId === viewer.sandboxId ? 0 : n.creatorKind === "real" ? 1 : 2;
  return [...notes].sort((a, b) => rank(a) - rank(b))[0]?.text;
}
