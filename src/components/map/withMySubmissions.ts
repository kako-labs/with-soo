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
        e: { day: date.getDate(), title, note: sub.note, image: sub.image || null },
        date,
        index,
        caption: title,
        reply: reply ? { note: reply } : undefined,
      };
    });
}

export function groupMomentsByDay(moments: Moment[]) {
  const byDay = new Map<number, Moment[]>();
  for (const moment of moments) {
    const day = moment.date.getDate();
    const photos = byDay.get(day) ?? [];
    photos.push(moment);
    byDay.set(day, photos);
  }
  return [...byDay].sort(([a], [b]) => a - b).map(([day, photos]) => ({ day, photos }));
}

const DATE_SPACING = 152;
const ROW_HEIGHT = 108;

export function positionRecordedMonth(moments: Moment[], days: number) {
  const byChallenge = new Map<string, Moment[]>();
  for (const moment of moments) {
    const photos = byChallenge.get(moment.s.id) ?? [];
    photos.push(moment);
    byChallenge.set(moment.s.id, photos);
  }

  const earlierDates = Array.from({ length: days + 1 }, (): number[] => []);
  const rows = [...byChallenge.values()].map((photos) => {
    const story = photos[0].s;
    const groups = groupMomentsByDay(photos);
    // Leave space between consecutive dates in the same row, expanding the shared calendar only when necessary.
    for (let i = 1; i < groups.length; i++) {
      earlierDates[groups[i].day].push(groups[i - 1].day);
    }
    return { story, groups };
  });

  const step = (MAP_LAST_DAY - MAP_FIRST_DAY) / days;
  const dayX = [MAP_FIRST_DAY - step / 2];
  for (let day = 1; day <= days; day++) {
    dayX[day] = Math.max(dayX[day - 1] + step, ...earlierDates[day].map((earlier) => dayX[earlier] + DATE_SPACING));
  }

  const expansion = Math.max(0, dayX[days] + step / 2 - MAP_LAST_DAY);
  const weekEdges = Array.from({ length: days + 1 }, (_, day) => {
    if (day === 0) return MAP_FIRST_DAY;
    if (day === days) return MAP_LAST_DAY + expansion;
    return (dayX[day] + dayX[day + 1]) / 2;
  });

  let height = 62;
  const lanes = (Object.keys(mapCategoryMeta) as MapCategory[]).map((category) => {
    const top = height;
    const categoryRows = rows.filter((row) => row.story.category === category)
      .map((row, index) => ({ ...row, y: top + 88 + index * ROW_HEIGHT }));
    const laneHeight = categoryRows.length ? 42 + categoryRows.length * ROW_HEIGHT : 64;
    height += laneHeight;
    return { category, top, height: laneHeight, rows: categoryRows };
  });

  return { lanes, height, width: MAP_WIDTH + expansion, expansion, dayX, weekEdges };
}
