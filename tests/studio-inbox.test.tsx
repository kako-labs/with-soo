import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { StudioInbox } from "@/components/studio/StudioInbox";
import { studioCardMedia } from "@/components/studio/studio-inbox-model";
import type { StudioRecord } from "@/lib/types";

const fixture = vi.hoisted(() => ({
  id: "third", title: "Tea time", author: "Dara", image: "/assets/table.jpg",
  firstImage: "/assets/rice-2.jpg", note: "My third try", firstNote: "",
  day: "Nov 29", yt: false, visibility: "community", request: true, changed: true,
} satisfies StudioRecord));

vi.mock("@/lib/preview-state", () => ({ usePreview: () => ({}) }));
vi.mock("@/components/ui/Overlay", () => ({ useOverlay: () => ({}) }));
vi.mock("@/components/studio/useStudioQueue", () => ({
  inboxFocus: {},
  useNow: () => 0,
  useStudioChallenges: () => ({ data: [] }),
  useStudioQueue: () => ({ queue: { records: [fixture], replies: {} } }),
}));

test("the Inbox comparison labels the immediate parent Previous try", () => {
  const markup = renderToStaticMarkup(<StudioInbox />);
  expect(markup).toContain('role="tab" aria-selected="false">Previous try</button>');
});

test("the previous photo uses its own note or its own empty state", () => {
  expect(studioCardMedia(fixture, true)).toEqual({ image: "/assets/rice-2.jpg", note: "A little moment, kept." });
  expect(studioCardMedia({ ...fixture, firstNote: "My second try" }, true)).toEqual({
    image: "/assets/rice-2.jpg", note: "My second try",
  });
  expect(studioCardMedia(fixture, false)).toEqual({ image: "/assets/table.jpg", note: "My third try" });
});
