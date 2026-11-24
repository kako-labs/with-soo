import { challenges } from "@/lib/mock/challenges";
import { mapCategoryMeta, type MapCategory, type MapEvent, type MapStory } from "@/lib/mock/map";
import { submittedAt } from "@/lib/records";
import type { PreviewState } from "@/lib/types";

export interface Moment {
  key: string;
  s: Pick<MapStory, "id" | "category" | "title">;
  e: MapEvent;
  date: Date;
  index: number;
  x: number;
  y: number;
  caption: string;
  reply?: { note: string; day?: number };
  submissionId?: string;
}

export const MAP_WIDTH = 1120;
export const MAP_FIRST_DAY = MAP_WIDTH * 0.18;
export const MAP_LAST_DAY = MAP_WIDTH * 0.95;

export function monthNumber(date: Date) {
  return date.getFullYear() * 12 + date.getMonth();
}

export function monthStart(month: number) {
  return new Date(Math.floor(month / 12), month % 12, 1);
}

export function recordedMoments(state: PreviewState): Moment[] {
  const counts = new Map<string, number>();

  return state.submissions
    .map((sub) => ({ sub, timestamp: submittedAt(sub) }))
    .filter(({ timestamp }) => timestamp > 0 && Number.isFinite(new Date(timestamp).getTime()))
    .sort((a, b) => a.timestamp - b.timestamp || a.sub.id.localeCompare(b.sub.id))
    .map(({ sub, timestamp }) => {
      const date = new Date(timestamp);
      const challenge = challenges[sub.challenge];
      const title = sub.title || challenge?.short || "My little moment";
      const index = counts.get(sub.challenge) ?? 0;
      const reply = state.creatorReplies["local:" + sub.id];

      counts.set(sub.challenge, index + 1);

      return {
        key: "local-" + sub.id,
        submissionId: sub.id,
        s: { id: sub.challenge, category: challenge?.category ?? "self", title: challenge?.short ?? title },
        e: { day: date.getDate(), title, note: sub.note, image: sub.image || challenge?.cover },
        date,
        index,
        x: 0,
        y: 0,
        caption: title,
        reply: reply ? { note: reply } : undefined,
      };
    });
}

export function positionRecordedMonth(moments: Moment[], days: number) {
  const positioned: Moment[] = [];
  let height = 62;
  const lanes = (Object.keys(mapCategoryMeta) as MapCategory[]).map((category) => {
    const rowEnds: number[] = [];
    const top = height;

    for (const moment of moments.filter((m) => m.s.category === category)) {
      const x = MAP_FIRST_DAY + (MAP_LAST_DAY - MAP_FIRST_DAY) * (moment.date.getDate() - 0.5) / days;
      // Neighboring dates can share a track only when their photo frames have room.
      const available = rowEnds.findIndex((end) => x - end >= 138);
      const row = available < 0 ? rowEnds.length : available;

      rowEnds[row] = x;
      positioned.push({ ...moment, x, y: top + 55 + row * 116 });
    }

    const laneHeight = Math.max(112, rowEnds.length * 116 + 12);
    height += laneHeight;
    return { category, top, height: laneHeight };
  });

  return { moments: positioned, lanes, height };
}
