import type { Category, Challenge, StudioChallenge } from "./types";

/** All date-only publishing rules use the creator's agreed timezone. */
export const CHALLENGE_TIME_ZONE = "Asia/Seoul";

export function koreanDate(date: Date | number = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CHALLENGE_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isChallengeAvailable(challenge: Pick<StudioChallenge, "status" | "startsOn">, now: Date = new Date()): boolean {
  return challenge.status === "live" || (challenge.status === "scheduled" &&
    isCalendarDate(challenge.startsOn) && challenge.startsOn <= koreanDate(now));
}

export const CATEGORY_LABELS: Record<Category, string> = {
  kitchen: "In the kitchen", outside: "A little outside", self: "Just for you",
};

export function challengeCategory(label: string): Category {
  if (/kitchen|cook|food|bake|meal/i.test(label)) return "kitchen";
  if (/outside|outdoor|walk|move|garden|nature/i.test(label)) return "outside";
  return "self";
}

export function toFanChallenge(challenge: StudioChallenge): Challenge {
  return {
    id: challenge.id, title: challenge.title, short: challenge.short,
    categoryLabel: challenge.category, category: challengeCategory(challenge.category),
    image: challenge.cover, cover: challenge.cover, time: challenge.time,
    description: challenge.description, ingredients: challenge.ingredients, steps: challenge.steps,
    tiny: "Start with one small step", tinyText: challenge.tiny || "Try a small version that feels right for you.",
    full: "Make it your own", fullText: challenge.full || "Follow Soo’s steps, or make a version of your own.",
  };
}
