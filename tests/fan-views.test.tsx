import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { Stamps } from "@/components/story/Stamps";
import { TodayView } from "@/components/today/TodayView";
import { TogetherView } from "@/components/together/TogetherView";
import { challenges } from "../scripts/seed/source/challenges";
import { posts } from "../scripts/seed/source/community";
import type { PreviewState } from "@/lib/types";

const fixture: PreviewState = {
  challenges: [{ ...challenges.walk, id: "garden", title: "Plant some mint", short: "My herb garden" }, challenges.comfort],
  community: [{ ...posts[0], id: "mint-fan", challenge: "garden", sample: false, name: "Rowan", note: "Mint is growing", title: "My mint plant", createdAt: Date.now(), userId: "another", likes: 7, sooPick: undefined }],
  circle: false, submissions: [], likes: ["mint-fan"], creatorReplies: {}, vote: "", poll: null, viewer: null,
};

vi.mock("@/lib/preview-state", () => ({ usePreview: () => ({ state: fixture, hydrated: false }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/components/ui/Overlay", () => ({ useOverlay: () => ({}) }));

it("features the live custom challenge, offers the earlier one, and reserves the cooking video for comfort", () => {
  const html = renderToStaticMarkup(createElement(TodayView));
  expect(html).toContain("Plant some mint");
  expect(html).toContain("Your kind of comfort bowl");
  expect(html).not.toContain("Watch Soo’s original kitchen story");
  expect(html).toMatch(/1 (?:person|table|participant)/);
});

it("uses the public feed for the photo wall and displays the persisted total once", () => {
  const html = renderToStaticMarkup(createElement(TogetherView));
  expect(html).toContain("Rowan");
  expect(html).toContain("My herb garden");
  expect(html).toMatch(/<\/svg>7<\/button>/);
  expect(html).not.toContain("Maya");
});

it("keeps earned stamps for a retired challenge", () => {
  const old = { id: "old", challenge: "archived", title: "Winter soup", note: "", privacy: "private" as const,
    youtube: false, request: false, image: "/assets/soup.jpg", filename: "soup.jpg", path: "soo" as const, parentId: "", createdAt: 123 };
  fixture.submissions.push(old);
  try {
    const html = renderToStaticMarkup(createElement(Stamps));
    expect(html).toContain("Winter soup");
    expect(html).toContain("Stamped");
  } finally {
    fixture.submissions.pop();
  }
});

it("recognizes the sole public contributor without asking them to be first", () => {
  const previous = fixture.community;
  fixture.community = [{ ...previous[0], mine: true }];
  try {
    const html = renderToStaticMarkup(createElement(TodayView));
    expect(html).toContain("1 person shared today");
    expect(html).not.toContain("Be the first");
  } finally {
    fixture.community = previous;
  }
});
