import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { config, proxy } from "../src/proxy";

const visit = (path: string, cookie = "") =>
  proxy(new NextRequest(`https://with-soo.netlify.app${path}`, { headers: cookie ? { cookie } : {} }));
const isRedirectToLogin = (res: Response) =>
  [307, 308].includes(res.status) && new URL(res.headers.get("location")!).pathname === "/login";

test("a signed-out visitor is sent to /login before any app page renders", () => {
  for (const path of ["/", "/together", "/me/map", "/circle", "/lounge", "/studio/inbox"]) {
    expect(isRedirectToLogin(visit(path)), path).toBe(true);
  }
});

test("a demo cookie or an Identity session lets the page render", () => {
  expect(visit("/", "withsoo_demo=abc.def").headers.get("x-middleware-next")).toBe("1");
  expect(visit("/circle", "nf_jwt=token").headers.get("x-middleware-next")).toBe("1");
  // An expired access token can still be refreshed in the browser.
  expect(visit("/together", "nf_refresh=r").headers.get("x-middleware-next")).toBe("1");
});

test("the proxy never runs for the sign-in page, APIs or static files", () => {
  const pattern = new RegExp(`^${(config.matcher as string[])[0]}$`);
  for (const path of ["/login", "/api/demo", "/api/uploads/u/x/y.jpg", "/_next/static/a.js", "/assets/walk.jpg", "/favicon.ico",
    "/.netlify/identity/authorize", "/.netlify/identity/user", "/.netlify/identity/settings", "/.netlify/images"]) {
    expect(pattern.test(path), path).toBe(false);
  }
  expect(pattern.test("/together")).toBe(true);
});
