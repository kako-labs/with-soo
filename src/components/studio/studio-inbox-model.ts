import { isChallengeAvailable } from "@/lib/challenge-catalog";
import type { StudioChallenge, StudioRecord } from "@/lib/types";

export function studioCardMedia(record: StudioRecord, showPrevious: boolean) {
  const previousImage = showPrevious && record.changed && record.firstImage;
  return {
    image: previousImage || record.image,
    note: (previousImage ? record.firstNote : record.note) || "A little moment, kept.",
  };
}

type CatalogChallenge = Pick<StudioChallenge, "id" | "title" | "short" | "cover" | "status" | "startsOn">;

interface ChallengeFilter {
  id: string;
  label: string;
  cover: string;
  active: boolean;
  archived: boolean;
}

export function buildChallengeFilters(
  catalog: CatalogChallenge[] | null,
  records: StudioRecord[],
  now: number,
  savedTitles: Record<string, string> = {},
) {
  const titles = new Map(Object.entries(savedTitles));
  for (const record of records) {
    if (record.challenge && !titles.has(record.challenge)) titles.set(record.challenge, record.title);
  }

  const filters = new Map<string, ChallengeFilter>();
  const date = new Date(now);
  for (const { id, title, short, cover, ...schedule } of catalog ?? []) {
    const active = isChallengeAvailable(schedule, date);
    if (active || titles.has(id)) {
      filters.set(id, { id, label: short || title, cover, active, archived: false });
    }
  }
  for (const [id, title] of titles) {
    if (filters.has(id)) continue;
    const archived = catalog !== null;
    filters.set(id, { id, label: title || (archived ? "Archived challenge" : "Challenge"), cover: "", active: false, archived });
  }
  return filters;
}

export interface StudioCardCursor {
  id?: string;
  index: number;
}

export function locateStudioCard(deck: { id: string }[], cursor: StudioCardCursor) {
  const selected = cursor.id === undefined ? -1 : deck.findIndex((record) => record.id === cursor.id);
  return selected >= 0 ? selected : Math.min(cursor.index, Math.max(0, deck.length - 1));
}
