#!/usr/bin/env node
// Post-deploy smoke test: node scripts/smoke.mjs <baseUrl>
// Health → start a demo → open the fan app and the photo wall → leave the demo.
// Only the demo start wakes the database (the plain health check does not).
const base = (process.argv[2] ?? "").replace(/\/$/, "");
if (!base) {
  console.error("usage: node scripts/smoke.mjs <baseUrl>");
  process.exit(2);
}
let cookie = "";
let failed = false;

async function step(name, path, init, expectStatus) {
  const res = await fetch(base + path, { redirect: "manual", ...init, headers: { ...(init?.headers ?? {}), ...(cookie ? { cookie } : {}) } });
  const set = res.headers.get("set-cookie");
  const demo = set && /withsoo_demo=([^;]*)/.exec(set);
  if (demo) cookie = demo[1] ? `withsoo_demo=${demo[1]}` : "";
  const ok = res.status === expectStatus;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${res.status}${ok ? "" : ` (expected ${expectStatus})`}`);
  if (!ok) failed = true;
  return res;
}

await step("health", "/api/health", {}, 200);
// Google sign-in depends on Netlify Identity's own endpoints being reachable without a session.
await step("identity settings", "/.netlify/identity/settings", {}, 200);
await step("start demo", "/api/demo", { method: "POST" }, 303);
if (!cookie) {
  console.log("FAIL start demo: no demo cookie");
  failed = true;
}
await step("fan app", "/", {}, 200);
await step("photo wall", "/together", {}, 200);
await step("studio switch", "/api/demo/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ as: "creator" }) }, 303);
await step("studio", "/studio", {}, 200);
await step("leave demo", "/api/demo", { method: "DELETE" }, 303);
process.exit(failed ? 1 : 0);
