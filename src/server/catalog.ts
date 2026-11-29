// Challenges as screens see them: starter challenges plus the ones Soo published.
import { and, eq, isNull } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { Viewer } from "@/server/auth";
import { visibleAuthor } from "@/server/db/visibility";
import { isChallengeAvailable, toFanChallenge } from "@/lib/challenge-catalog";
import type { Challenge, StudioChallenge } from "@/lib/types";

const { challenges, users } = schema;
export type ChallengeRow = typeof challenges.$inferSelect;

export function toStudioChallenge(row: ChallengeRow): StudioChallenge {
  return {
    id: row.id, title: row.title, short: row.short, category: row.categoryLabel, cover: row.cover, time: row.timeLabel,
    description: row.description, tiny: row.tinyText, full: row.fullText, ingredients: row.ingredients, steps: row.steps,
    status: row.status, startsOn: row.startsOn ?? "", builtIn: row.isStarter, updatedAt: row.updatedAt.getTime(),
  };
}

function toChallenge(row: ChallengeRow): Challenge {
  const fan = toFanChallenge(toStudioChallenge(row));
  return { ...fan, image: row.image || row.cover, tiny: row.tinyLabel || fan.tiny, full: row.fullLabel || fan.full };
}

/** Challenges whose creator the viewer may see, excluding deleted ones. */
export async function visibleChallenges(viewer: Viewer): Promise<ChallengeRow[]> {
  const rows = await getDb()
    .select({ c: challenges })
    .from(challenges)
    .innerJoin(users, eq(users.id, challenges.creatorId))
    .where(and(isNull(challenges.deletedAt), visibleAuthor(viewer)));
  return rows.map((r) => r.c);
}

/** Newly published challenges lead; starter challenges stay available after them. */
export async function activeChallenges(viewer: Viewer, now = new Date()): Promise<Challenge[]> {
  const rows = (await visibleChallenges(viewer)).filter((row) => isChallengeAvailable(toStudioChallenge(row), now));
  const custom = rows.filter((r) => !r.isStarter).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  const starters = rows.filter((r) => r.isStarter).sort((a, b) => a.position - b.position);
  return [...custom, ...starters].map(toChallenge);
}
