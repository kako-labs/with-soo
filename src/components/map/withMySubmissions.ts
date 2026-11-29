import type { MapEvent, MapStory } from "@/lib/mock/map";
import type { PreviewState, Visibility } from "@/lib/types";

export interface Moment {
  key: string;
  s: Pick<MapStory, "id" | "category" | "title"> & { categoryLabel: string };
  e: MapEvent;
  date: Date;
  index: number;
  caption: string;
  reply?: { note: string; day?: number };
  submissionId?: string;
  privacy?: Visibility;
  youtube?: boolean;
  request?: boolean;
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
  const challenges = new Map(state.challenges.map(c => [c.id, c]));
  const counts = new Map<string, number>();

  return state.submissions
    .map((sub) => ({ sub, timestamp: sub.createdAt }))
    .filter(({ timestamp }) => Number.isFinite(timestamp) && Number.isFinite(new Date(timestamp).getTime()))
    .sort((a, b) => a.timestamp - b.timestamp || a.sub.id.localeCompare(b.sub.id))
    .map(({ sub, timestamp }) => {
      const date = new Date(timestamp);
      const challenge = challenges.get(sub.challenge);
      const title = sub.title || challenge?.short || "My little moment";
      const index = counts.get(sub.challenge) ?? 0;
      const reply = state.creatorReplies["local:" + sub.id];

      counts.set(sub.challenge, index + 1);

      return {
        key: "local-" + sub.id,
        submissionId: sub.id,
        privacy: sub.privacy, youtube: sub.youtube, request: sub.request,
        s: { id: sub.challenge, category: challenge?.category ?? "self", categoryLabel: challenge?.categoryLabel ?? "Past challenges", title: challenge?.short ?? title },
        e: { day: date.getDate(), title, note: sub.note, image: sub.image || null },
        date,
        index,
        caption: title,
        reply: reply ? { note: reply } : undefined,
      };
    });
}

const DATE_SPACING = 152;
const ROW_HEIGHT = 108;
const STANDALONE_SPACING = 86;
const STANDALONE_ROW_HEIGHT = 112;

export function positionRecordedMonth(moments: Moment[], days: number) {
  const challenges = new Map<string, { story: Moment["s"]; photosByDay: Map<number, Moment[]> }>();

  for (const moment of moments) {
    const row = challenges.get(moment.s.id) ?? { story: moment.s, photosByDay: new Map<number, Moment[]>() };
    const day = moment.date.getDate();
    const photos = row.photosByDay.get(day) ?? [];
    photos.push(moment);
    row.photosByDay.set(day, photos);
    challenges.set(moment.s.id, row);
  }

  const earlierDates = Array.from({ length: days + 1 }, (): number[] => []);
  const rows = [...challenges.values()].map(({ story, photosByDay }) => {
    const groups = [...photosByDay].sort(([a], [b]) => a - b).map(([day, photos]) => ({ day, photos }));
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
  const categories = new Map(rows.map(({ story }) => [story.categoryLabel, story.category]));
  const lanes = [...categories].map(([label, category]) => {
    const top = height;
    const categoryRows = rows.filter((row) => row.story.categoryLabel === label);
    const connected = categoryRows.filter((row) => row.groups.length > 1)
      .map((row, index) => ({ ...row, y: top + 88 + index * ROW_HEIGHT, standalone: false }));
    const singleDates = categoryRows.filter((row) => row.groups.length === 1)
      .sort((a, b) => a.groups[0].day - b.groups[0].day);
    const lastXByTrack: number[] = [];
    const standaloneTop = top + 42 + connected.length * ROW_HEIGHT + (connected.length && singleDates.length ? 8 : 0);
    const standalone = singleDates.map((row) => {
      const x = dayX[row.groups[0].day];
      const available = lastXByTrack.findIndex((lastX) => x - lastX >= STANDALONE_SPACING);
      const track = available === -1 ? lastXByTrack.length : available;
      lastXByTrack[track] = x;
      return { ...row, y: standaloneTop + 39 + track * STANDALONE_ROW_HEIGHT, standalone: true };
    });
    const laneHeight = standalone.length
      ? standaloneTop - top + lastXByTrack.length * STANDALONE_ROW_HEIGHT + 6
      : Math.max(64, 42 + connected.length * ROW_HEIGHT);
    height += laneHeight;
    return {
      category, label, top, height: laneHeight,
      standaloneTop: standalone.length ? standaloneTop : undefined,
      rows: [...connected, ...standalone],
    };
  });

  return { lanes, height: Math.max(224, height), width: MAP_WIDTH + expansion, expansion, dayX, weekEdges };
}
