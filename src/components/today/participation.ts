import { koreanDate } from "@/lib/challenge-catalog";
import type { PreviewState } from "@/lib/types";

export function todayParticipation(state: PreviewState, challengeId: string, now = Date.now()) {
  const today = koreanDate(now);
  const own = state.submissions.find((s) => s.challenge === challengeId && koreanDate(s.createdAt) === today);
  const participants = new Set(state.community
    .filter((p) => !p.sample && p.challenge === challengeId && p.createdAt != null && koreanDate(p.createdAt) === today)
    .map((p) => p.userId));
  return { own, joined: participants.size };
}
