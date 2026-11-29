import { describe, expect, test } from "vitest";
import { isCalendarDate, koreanDate, isChallengeAvailable, toFanChallenge } from "../src/lib/challenge-catalog";
import type { StudioChallenge } from "../src/lib/types";

const challenge: StudioChallenge = {
  id: "tea", title: "A cup together", short: "Tea time", category: "Make something",
  cover: "/assets/table.jpg", time: "", description: "Slow down", tiny: "", full: "",
  ingredients: [{ name: "Tea" }], steps: ["Boil water"], status: "scheduled", startsOn: "2026-12-01", updatedAt: 1,
};

describe("challenge availability", () => {
  test("validates real calendar dates, including leap days and year boundaries", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
    for (const date of ["2026-02-29", "2026-02-31", "2026-13-01", "2026-00-01", "2026-2-01", "2026-12-32"]) {
      expect(isCalendarDate(date)).toBe(false);
    }
    expect(isCalendarDate("2026-12-31")).toBe(true);
  });
  test("publishes at midnight in Seoul and excludes drafts and future schedules", () => {
    const before = new Date("2026-11-30T14:59:59Z");
    const midnight = new Date("2026-11-30T15:00:00Z");
    expect(koreanDate(before)).toBe("2026-11-30");
    expect(koreanDate(midnight)).toBe("2026-12-01");
    expect(isChallengeAvailable(challenge, before)).toBe(false);
    expect(isChallengeAvailable(challenge, midnight)).toBe(true);
    expect(isChallengeAvailable({ ...challenge, status: "draft" }, midnight)).toBe(false);
    expect(isChallengeAvailable({ ...challenge, startsOn: "2026-02-31" }, midnight)).toBe(false);
  });
  test("preserves custom content without borrowing the kitchen starter", () => {
    expect(toFanChallenge(challenge)).toMatchObject({ id: "tea", title: "A cup together", short: "Tea time",
      category: "self", categoryLabel: "Make something", cover: "/assets/table.jpg", ingredients: [{ name: "Tea" }], steps: ["Boil water"] });
  });
});
