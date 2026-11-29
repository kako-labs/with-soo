import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { expect, test } from "vitest";
import { SocialLogin } from "../src/components/auth/SocialLogin";

test("the sign-in page explains when demo starts are temporarily limited", () => {
  expect(renderToStaticMarkup(createElement(SocialLogin, { notice: "busy" }))).toContain("Too many demos");
  expect(renderToStaticMarkup(createElement(SocialLogin, {}))).not.toContain("Too many demos");
});

test("the sign-in page has no link back into the app it would bounce from", () => {
  expect(renderToStaticMarkup(createElement(SocialLogin, {}))).not.toContain("Back to home");
});

test("a second submit of the demo form is ignored, so a double click starts one demo", async () => {
  const { submitOnce } = await import("../src/components/auth/SocialLogin");
  const guard = { current: false };
  const prevented: number[] = [];
  const event = (n: number) => ({ preventDefault: () => prevented.push(n) });
  expect(submitOnce(guard, event(1))).toBe(true);
  expect(submitOnce(guard, event(2))).toBe(false);
  expect(prevented).toEqual([2]);
});
