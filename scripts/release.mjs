#!/usr/bin/env node
// Local release while GitHub Actions minutes are exhausted — same steps as the CI deploy job:
// checks → production deploy (Netlify applies DB migrations before publish) → smoke test → deep health.
// Usage: npm run release   (optional: HEALTH_TOKEN=... for the deep health check)
import { execSync } from "node:child_process";

const SITE = "https://with-soo.netlify.app";
const run = (cmd) => execSync(cmd, { stdio: "inherit" });
const out = (cmd) => execSync(cmd, { encoding: "utf8" }).trim();

// Production must be exactly what is on origin/main.
run("git fetch origin main --quiet");
if (out("git rev-parse --abbrev-ref HEAD") !== "main") throw new Error("Release from the main branch only");
if (out("git status --porcelain")) throw new Error("Working tree is not clean");
const sha = out("git rev-parse HEAD");
if (sha !== out("git rev-parse origin/main")) throw new Error("Local main differs from origin/main — pull or push first");

console.log(`\n▶ Checks for ${sha.slice(0, 7)}`);
run("npx next typegen");
run("npx tsc --noEmit");
run("npm run lint");
run("npm test");

console.log("\n▶ Production deploy");
run(`netlify deploy --build --prod --message "${sha}"`);

console.log("\n▶ Smoke test");
run(`node scripts/smoke.mjs ${SITE}`);

if (process.env.HEALTH_TOKEN) {
  console.log("\n▶ Deep health");
  run(`curl --fail --silent --show-error -H "x-health-token: ${process.env.HEALTH_TOKEN}" "${SITE}/api/health?deep=1"`);
} else {
  console.log("\n(deep health skipped: set HEALTH_TOKEN to run it)");
}
console.log(`\n✔ Released ${sha.slice(0, 7)} to ${SITE}`);
