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
