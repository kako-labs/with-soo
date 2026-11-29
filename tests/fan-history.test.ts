import { expect, it } from "vitest";
import type { CommunityPost, PreviewState, Submission } from "@/lib/types";
import { challenges } from "../scripts/seed/source/challenges";
import { recordedMoments, positionRecordedMonth, monthNumber } from "@/components/map/withMySubmissions";
import { todayParticipation } from "@/components/today/participation";
import { LatestRead } from "@/lib/latest-read";

const attempt = (id: string, challenge: string, date: string): Submission => ({
  id, challenge, title: id, note: "My " + id, privacy: "private", youtube: false,
  request: false, image: "/assets/table.jpg", filename: "table.jpg", path: "soo",
  parentId: "", createdAt: Date.parse(date),
});

const state: PreviewState = {
  challenges: [{ ...challenges.walk, id: "garden", short: "Garden walk" }],
  submissions: [
    attempt("second", "garden", "2026-01-31T11:00:00Z"),
    attempt("older", "archived", "2025-12-31T08:00:00Z"),
    attempt("third", "garden", "2026-02-01T10:00:00Z"),
    attempt("first", "garden", "2026-01-31T10:00:00Z"),
    attempt("today-private", "garden", "2026-02-01T15:01:00Z"),
  ],
  circle: false, creatorReplies: { "local:second": "Lovely retry" }, vote: "", poll: null, viewer: null, likes: [], community: [],
};

it("keeps every saved date and historical challenge across calendar years", () => {
  const items = recordedMoments(state);
  expect(items.map((m) => m.submissionId)).toEqual(["older", "first", "second", "third", "today-private"]);
  expect(items[0].s.id).toBe("archived");
  expect(items[1].s).toMatchObject({ id: "garden", category: "outside", title: "Garden walk" });
  expect(new Set(items.map((m) => monthNumber(m.date))).size).toBe(3);
});

it("keeps same-day retries addressable and attaches a reply only to its record", () => {
  const january = recordedMoments(state).filter((m) => m.date.getMonth() === 0);
  const { groups } = positionRecordedMonth(january, 31).lanes[0].rows[0];
  expect(groups.map((g) => g.day)).toEqual([31]);
  expect(groups[0].photos.map((m) => [m.key, m.index, m.reply?.note])).toEqual([
    ["local-first", 0, undefined], ["local-second", 1, "Lovely retry"],
  ]);
});

it("matches own participation by challenge and Korean day, including private photos, and counts distinct public participants", () => {
  const now = Date.parse("2026-02-02T01:00:00+09:00");
  const post = (id: string, userId: string, challenge: string, createdAt: string, sample = false): CommunityPost => ({
    id, userId, challenge, sample, createdAt: Date.parse(createdAt), title: id, note: "", image: "",
    name: "Fan", initial: "F", color: "pink", likes: 0, label: "", place: "", kind: "first", duration: "",
  });
  const today = "2026-02-01T15:05:00Z";
  const community = [
    post("one", "fan", "garden", today), post("retry", "fan", "garden", today),
    post("two", "other", "garden", today), post("demo", "sample", "garden", today, true),
    post("last", "other2", "garden", "2026-02-01T14:59:00Z"), post("walk", "other3", "walk", today),
    post("old", "other4", "garden", "2026-01-24T12:00:00Z"),
  ];
  const result = todayParticipation({ ...state, community }, "garden", now);
  expect(result.own?.id).toBe("today-private");
  expect(result.joined).toBe(2);
  // The last 7 Korean days, samples included, so a quiet day (or a demo) is not shown as empty.
  expect(result.thisWeek).toBe(4);
  expect(todayParticipation(state, "walk", now).own).toBeUndefined();
  expect(todayParticipation(state, "garden", now + 86_400_000).own).toBeUndefined();
});

it("ignores a delayed read after a write and a superseded read error", async () => {
  const gate = new LatestRead();
  const first = Promise.withResolvers<string>();
  const second = Promise.withResolvers<string>();
  const values: string[] = [];
  const errors: unknown[] = [];
  const old = gate.run(() => first.promise, (v) => values.push(v), (e) => errors.push(e));
  const pending = gate.run(() => second.promise, (v) => values.push(v), (e) => errors.push(e));
  first.reject(new Error("earlier request"));
  gate.invalidate();
  second.resolve("before save");
  await Promise.all([old, pending]);
  await gate.run(async () => "after save", (v) => values.push(v), (e) => errors.push(e));
  expect(values).toEqual(["after save"]);
  expect(errors).toEqual([]);
});

it("retains the original audience and permission of a saved photo after its challenge closes", () => {
  const archived = recordedMoments(state).find((m) => m.submissionId === "older");
  expect(archived).toMatchObject({ privacy: "private", request: false, youtube: false });
});
