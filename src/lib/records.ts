import { challenges } from "@/lib/mock/challenges";
import { studioSamples } from "@/lib/mock/community";
import type { PreviewState, StudioRecord } from "@/lib/types";

/**
 * 시안 experience.js의 experienceRecords(): 가상 팬 기록 + 이 브라우저에서 올린 내 기록.
 * Studio(크리에이터 화면)와 My story가 같이 쓴다.
 */
export function experienceRecords(state: PreviewState): StudioRecord[] {
  const local = state.submissions.map((s): StudioRecord => {
    const parent = state.submissions.find((p) => p.id === s.parentId);
    return {
      id: "local:" + s.id,
      author: "You",
      title: s.title,
      image: s.image || challenges[s.challenge]?.cover || "",
      firstImage: parent?.image || "",
      note: s.note,
      firstNote: parent?.note || "",
      firstDay: "Earlier attempt",
      day: "Your local preview",
      yt: !!s.youtube,
      visibility: s.privacy,
      request: !!s.request,
      changed: !!parent,
      sourceId: s.id,
    };
  });
  return [...studioSamples, ...local];
}
