import type { PreviewState, Submission } from "@/lib/types";

/** Circle: SOO 반응 요청은 한 달에 2번 (가입 안내 문구와 같은 값) */
export const REACTIONS_PER_MONTH = 2;

/** 올린 시각(ms) */
export function submittedAt(s: Submission): number {
  return s.createdAt || 0;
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
