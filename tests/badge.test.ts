import { expect, test } from "vitest";
import { hasNetlifyBadge } from "../src/components/shell/NetlifyBadgeSpace";

test("the Netlify badge is detected by its frame", () => {
  expect(hasNetlifyBadge({ getElementById: (id: string) => (id === "nl-badge-frame" ? ({} as HTMLElement) : null) })).toBe(true);
  expect(hasNetlifyBadge({ getElementById: () => null })).toBe(false);
});
