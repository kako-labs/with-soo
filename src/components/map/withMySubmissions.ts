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

const CARD_SPACING = 111;
const TRACK_HEIGHT = 116;

type Span = { start: number; end: number };

export function recordedDayX(day: number, days: number) {
  return MAP_FIRST_DAY + (MAP_LAST_DAY - MAP_FIRST_DAY) * (day - 0.5) / days;
}

function planThread(thread: Moment[], days: number) {
  const lastPhotoByTrack: number[] = [];
  const points = thread.map((moment) => {
    const x = recordedDayX(moment.date.getDate(), days);
    const freeTrack = lastPhotoByTrack.findIndex((previous) => x - previous >= CARD_SPACING);
    const track = freeTrack === -1 ? lastPhotoByTrack.length : freeTrack;
    lastPhotoByTrack[track] = x;
    return { moment, x, track };
  });

  const spans = lastPhotoByTrack.map((): Span[] => []);
  for (const [index, point] of points.entries()) {
    const previous = points[index - 1];
    if (!previous) {
      spans[point.track].push({ start: point.x, end: point.x });
      continue;
    }

    // Reserve all rows the connector crosses, so later threads cannot put a photo in its way.
    const start = Math.min(previous.track, point.track);
    const end = Math.max(previous.track, point.track);
    for (let track = start; track <= end; track++) {
      spans[track].push({ start: previous.x, end: point.x });
    }
  }
  return { points, spans };
}

function canShareTrack(first: Span, second: Span) {
  return first.end + CARD_SPACING <= second.start || second.end + CARD_SPACING <= first.start;
}

export function positionRecordedMonth(moments: Moment[], days: number) {
  const positioned = new Map<string, Moment>();
  let height = 62;

  const lanes = (Object.keys(mapCategoryMeta) as MapCategory[]).map((category) => {
    const threads = new Map<string, Moment[]>();
    for (const moment of moments.filter((m) => m.s.category === category)) {
      const thread = threads.get(moment.s.id) ?? [];
      thread.push(moment);
      threads.set(moment.s.id, thread);
    }

    // Place the longest visible threads first; short threads and single photos can use their gaps.
    const plans = [...threads.values()]
      .map((thread) => planThread(thread, days))
      .sort((a, b) => {
        const extent = (plan: typeof a) => plan.points[plan.points.length - 1].x - plan.points[0].x;
        return extent(b) - extent(a) || a.points[0].x - b.points[0].x;
      });
    const usedTracks: Span[][] = [];
    const top = height;

    for (const { points, spans } of plans) {
      let firstTrack = 0;
      while (!spans.every((segments, offset) =>
        segments.every((segment) =>
          (usedTracks[firstTrack + offset] ?? []).every((used) => canShareTrack(used, segment)),
        ),
      )) {
        firstTrack++;
      }

      spans.forEach((segments, offset) => {
        const track = firstTrack + offset;
        usedTracks[track] = [...(usedTracks[track] ?? []), ...segments];
      });
      for (const { moment, x, track } of points) {
        positioned.set(moment.key, { ...moment, x, y: top + 55 + (firstTrack + track) * TRACK_HEIGHT });
      }
    }

    const laneHeight = Math.max(112, usedTracks.length * TRACK_HEIGHT + 12);
    height += laneHeight;
    return { category, top, height: laneHeight };
  });

  return { moments: moments.map((moment) => positioned.get(moment.key) ?? moment), lanes, height };
}
