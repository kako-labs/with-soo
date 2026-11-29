import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { expect, test, vi } from "vitest";

const preview = vi.hoisted(() => ({ viewer: null as null | { kind: "real" | "guest"; role: "fan" | "creator"; name: string } }));
vi.mock("@/lib/preview-state", () => ({ usePreview: () => ({ state: { viewer: preview.viewer } }) }));
vi.mock("@/lib/identity-client", () => ({ signOut: vi.fn() }));
const { SignOutButton, HeaderAccount } = await import("../src/components/shell/DemoControls");

test("a signed-in user can sign out; demo visitors use Exit demo instead", () => {
  preview.viewer = { kind: "real", role: "fan", name: "Ann" };
  expect(renderToStaticMarkup(createElement(SignOutButton))).toContain("Sign out");
  preview.viewer = { kind: "guest", role: "fan", name: "Guest" };
  expect(renderToStaticMarkup(createElement(SignOutButton))).toBe("");
});

test("the header offers Sign in to demo visitors and Sign out to signed-in users", () => {
  preview.viewer = { kind: "guest", role: "fan", name: "Guest" };
  expect(renderToStaticMarkup(createElement(HeaderAccount))).toContain("Sign in");
  preview.viewer = { kind: "real", role: "fan", name: "Ann" };
  const html = renderToStaticMarkup(createElement(HeaderAccount));
  expect(html).toContain("Sign out");
  expect(html).not.toContain("Sign in");
});
