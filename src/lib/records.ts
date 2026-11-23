import { challenges } from "@/lib/mock/challenges";
import { studioSamples } from "@/lib/mock/community";
import type { PreviewState, StudioRecord, Submission } from "@/lib/types";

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

/** Circle: SOO 반응 요청은 한 달에 2번 (가입 안내 문구와 같은 값) */
export const REACTIONS_PER_MONTH = 2;

/** 올린 시각. 예전 기록은 id("moment-<ms>")에서 읽는다 */
export function submittedAt(s: Submission): number {
  return s.createdAt ?? (Number(s.id.replace("moment-", "")) || 0);
}

/** 이번 달에 남은 반응 요청 수 */
export function reactionsLeft(state: PreviewState, now = new Date()): number {
  const used = state.submissions.filter((s) => {
    if (!s.request) return false;
    const d = new Date(submittedAt(s));
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  return Math.max(0, REACTIONS_PER_MONTH - used);
}

/** "Today" / "Yesterday" / "Nov 21" */
export function dayLabel(time: number, now = new Date()): string {
  if (!time) return "Earlier";
  const d = new Date(time);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(now) - start(d)) / 86_400_000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
