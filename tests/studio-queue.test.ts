import { describe, expect, it, vi } from "vitest";
import { createStudioResource } from "@/components/studio/studio-resource";
import { buildChallengeFilters, locateStudioCard } from "@/components/studio/studio-inbox-model";
import type { StudioChallenge, StudioRecord } from "@/lib/types";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((accept, decline) => {
    resolve = accept;
    reject = decline;
  });
  return { promise, resolve, reject };
}

describe("Studio data refresh", () => {
  it("distinguishes a failed initial queue read from a successful empty queue", async () => {
    const resource = createStudioResource(vi.fn<() => Promise<string[]>>()
      .mockRejectedValueOnce(new Error("Database unavailable"))
      .mockResolvedValueOnce([]));

    await resource.refresh();
    expect(resource.getSnapshot()).toEqual({ data: null, pending: false, error: true });

    await resource.refresh();
    expect(resource.getSnapshot()).toEqual({ data: [], pending: false, error: false });
  });

  it("preserves the last queue during a refresh and after a refresh failure", async () => {
    const request = deferred<string[]>();
    const resource = createStudioResource(vi.fn<() => Promise<string[]>>()
      .mockResolvedValueOnce(["photo"])
      .mockReturnValueOnce(request.promise));

    await resource.refresh();
    const pending = resource.refresh();
    expect(resource.getSnapshot()).toEqual({ data: ["photo"], pending: true, error: false });
    request.reject(new Error("Database unavailable"));
    await pending;
    expect(resource.getSnapshot()).toEqual({ data: ["photo"], pending: false, error: true });
  });

  it("loads new work on focus, navigation, and an explicit refresh", async () => {
    const browser = new EventTarget();
    const resource = createStudioResource(vi.fn<() => Promise<string[]>>()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(["a"])
      .mockResolvedValueOnce(["a", "b"])
      .mockResolvedValueOnce(["a", "b", "c"]));

    const disconnect = resource.connect(browser, "/studio");
    await Promise.resolve();
    expect(resource.getSnapshot().data).toEqual([]);

    browser.dispatchEvent(new Event("focus"));
    await Promise.resolve();
    expect(resource.getSnapshot().data).toEqual(["a"]);

    const disconnectInbox = resource.connect(browser, "/studio/inbox");
    disconnect();
    await Promise.resolve();
    expect(resource.getSnapshot().data).toEqual(["a", "b"]);

    await resource.refresh();
    expect(resource.getSnapshot().data).toEqual(["a", "b", "c"]);
    disconnectInbox();
  });

  it("refreshes once on focus while a shared queue read is pending", async () => {
    const browser = new EventTarget();
    const older = deferred<string[]>();
    const newer = deferred<string[]>();
    const load = vi.fn(() => newer.promise).mockReturnValueOnce(older.promise);
    const resource = createStudioResource(load);
    const disconnectLayout = resource.connect(browser, "/studio/inbox");
    const disconnectPage = resource.connect(browser, "/studio/inbox");

    browser.dispatchEvent(new Event("focus"));
    expect(load).toHaveBeenCalledTimes(2);
    older.resolve([]);
    await Promise.resolve();
    expect(resource.getSnapshot()).toEqual({ data: null, pending: true, error: false });

    newer.resolve(["new photo"]);
    await Promise.resolve();
    expect(resource.getSnapshot().data).toEqual(["new photo"]);

    disconnectLayout();
    browser.dispatchEvent(new Event("focus"));
    expect(load).toHaveBeenCalledTimes(3);
    disconnectPage();
    browser.dispatchEvent(new Event("focus"));
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("ignores an earlier read when a newer queue arrives first", async () => {
    const older = deferred<string[]>();
    const newer = deferred<string[]>();
    const resource = createStudioResource(vi.fn<() => Promise<string[]>>()
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise));

    const first = resource.refresh();
    const last = resource.refresh();
    newer.resolve(["new photo"]);
    await last;
    older.resolve([]);
    await first;

    expect(resource.getSnapshot()).toEqual({ data: ["new photo"], pending: false, error: false });
  });

  it("ignores an earlier failure after a newer queue succeeds", async () => {
    const older = deferred<string[]>();
    const resource = createStudioResource(vi.fn<() => Promise<string[]>>()
      .mockReturnValueOnce(older.promise)
      .mockResolvedValueOnce(["new photo"]));

    const first = resource.refresh();
    await resource.refresh();
    older.reject(new Error("Older refresh failed"));
    await first;

    expect(resource.getSnapshot()).toEqual({ data: ["new photo"], pending: false, error: false });
  });

  it("keeps an acknowledged reply when an older queue read completes later", async () => {
    const response = deferred<{ replies: Record<string, string> }>();
    const resource = createStudioResource(vi.fn<() => Promise<{ replies: Record<string, string> }>>()
      .mockResolvedValueOnce({ replies: {} })
      .mockReturnValueOnce(response.promise));

    await resource.refresh();
    const refresh = resource.refresh();
    resource.update(() => ({ replies: { photo: "Thank you!" } }));
    response.resolve({ replies: {} });
    await refresh;

    expect(resource.getSnapshot()).toEqual({
      data: { replies: { photo: "Thank you!" } },
      pending: false,
      error: false,
    });
  });
});

function record(challenge: string | undefined, title: string): StudioRecord {
  return {
    id: title, challenge, title, author: "Dara", image: "/uploads/photo.webp",
    note: "I made it", day: "Nov 29", yt: false, visibility: "community",
    request: true, changed: false,
  };
}

describe("Inbox filters and selection", () => {
  it("uses current names for renamed inactive challenges with a photo", () => {
    const now = Date.parse("2026-11-29T12:00:00+09:00");
    const catalog = [
      { id: "draft", title: "Tea for two", short: "Tea time", cover: "/uploads/tea.webp", status: "draft", startsOn: "" },
      { id: "scheduled", title: "Prepare a picnic", short: "The picnic", cover: "", status: "scheduled", startsOn: "2026-12-01" },
      { id: "unrelated", title: "Blank draft", short: "", cover: "", status: "draft", startsOn: "" },
      { id: "live", title: "Go for a walk", short: "Walk", cover: "", status: "live", startsOn: "" },
    ] satisfies Pick<StudioChallenge, "id" | "title" | "short" | "cover" | "status" | "startsOn">[];
    const records = [record("draft", "Old tea name"), record("deleted", "Summer walk")];
    const filters = buildChallengeFilters(catalog, records, now, { scheduled: "Old picnic name" });

    expect(filters.get("draft")).toEqual({ id: "draft", label: "Tea time", cover: "/uploads/tea.webp", active: false, archived: false });
    expect(filters.get("scheduled")).toMatchObject({ label: "The picnic", active: false, archived: false });
    expect(filters.get("deleted")).toMatchObject({ label: "Summer walk", active: false, archived: true });
    expect(filters.get("live")).toMatchObject({ label: "Walk", active: true, archived: false });
    expect(filters.has("unrelated")).toBe(false);
  });

  it("uses the saved title without marking a challenge archived before the catalog loads", () => {
    const filters = buildChallengeFilters(null, [record("older", "Evening walk")], 0);
    expect(filters.get("older")).toMatchObject({ label: "Evening walk", archived: false });
  });

  it("keeps the selected record when refresh inserts a photo ahead of it", () => {
    const items = [{ id: "new" }, { id: "first" }, { id: "selected" }];
    expect(locateStudioCard(items, { id: "selected", index: 1 })).toBe(2);
  });

  it("uses the nearest deck position if the selected record is gone", () => {
    expect(locateStudioCard([{ id: "first" }], { id: "removed", index: 1 })).toBe(0);
  });
});
