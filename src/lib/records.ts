import type { Submission } from "@/lib/types";

export function momentHref(id: string): string {
  return `/me?moment=${encodeURIComponent(id)}`;
}

/** 올린 시각(ms) */
export function submittedAt(s: Submission): number {
  return s.createdAt || 0;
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
