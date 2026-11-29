import { koreanDate } from "@/lib/challenge-catalog";
import type { PreviewState } from "@/lib/types";

const WEEK_MS = 7 * 86_400_000;

export function todayParticipation(state: PreviewState, challengeId: string, now = Date.now()) {
  const today = koreanDate(now);
  const own = state.submissions.find((s) => s.challenge === challengeId && koreanDate(s.createdAt) === today);
  const forChallenge = state.community.filter((p) => p.challenge === challengeId && p.createdAt != null);
  const participants = new Set(forChallenge
    .filter((p) => !p.sample && koreanDate(p.createdAt!) === today)
    .map((p) => p.userId));
  // Last 7 days, samples included, so a quiet day (or a demo) does not read as empty.
  const weekStart = koreanDate(now - WEEK_MS + 86_400_000);
  const thisWeek = new Set(forChallenge.filter((p) => koreanDate(p.createdAt!) >= weekStart).map((p) => p.userId));
  return { own, joined: participants.size, thisWeek: thisWeek.size };
}
