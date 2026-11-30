# with soo — Operations

How the service stays up, ships changes and is watched. Items are configured in this repository or in the Netlify / GitHub / Stripe / Sentry dashboards as stated; anything not live yet is marked **(pending)**.

## Scaling

- **Stateless servers.** Sessions live in cookies (Netlify Identity, signed demo cookie), photos in Netlify Blobs, data in Netlify Database. Netlify runs the Next.js server as functions that scale with concurrent requests; nothing is pinned to one machine.
- **CDN first.** Netlify's edge stores every static file: hashed Next.js bundles are served `public, max-age=31536000, immutable`; sample photos under `/assets` are recompressed (long side ≤1200 px) and served `public, max-age=86400, stale-while-revalidate=604800` (`netlify.toml`); public photos from `/api/uploads` (community photos of real users, published challenge covers of a real creator) are served `public, max-age=31536000, immutable` without looking up the viewer, private ones `private, no-store`.
- **Database.** Postgres on Netlify Database. On the current Free plan it runs at a fixed 1 compute unit and sleeps after 5 minutes idle. Before a creator promotion we move to a paid plan, which enables auto-scaling (up to 4 CU on Personal, 16 on Pro) and removes the monthly compute cap.

## CI/CD

| Stage | What runs | Where |
|---|---|---|
| Pull request | `next typegen` → `tsc --noEmit` → ESLint → Vitest (134 tests, each file on an in-memory Postgres with all migrations) → `next build` | `.github/workflows/ci.yml` (`checks`) |
| Merge to `main` | checks → `netlify deploy --build --prod` → smoke test → deep health check | `.github/workflows/ci.yml` (`deploy`) |
| Database migrations | Applied by Netlify immediately before the new deploy is published; a failed migration blocks publishing | `netlify/database/migrations/` |
| Dependencies | Dependabot weekly, minor and patch updates only | `.github/dependabot.yml` |

The production smoke test (`scripts/smoke.mjs`) checks health and the Netlify Identity endpoint (Google sign-in), starts a demo, opens the fan app, the photo wall and Soo's studio, and leaves the demo.

There are no per-PR preview deploys: Netlify builds private organization repositories from Git only on paid plans, so deploys run from CI with the Netlify CLI. Changes are previewed locally with `netlify dev` (local Postgres, same migrations); creator flows are exercised through a demo sandbox's Soo.

> **Note (Nov 30 – Dec 2):** the organization's GitHub Actions minutes ran out for the month. Until they reset, the same pipeline runs locally with `npm run release` (`scripts/release.mjs`): it only deploys a clean `main` that equals `origin/main`, then runs the same checks, deploy, smoke test and deep health check.

## Monitoring

| Signal | Setup |
|---|---|
| Uptime | `GET /api/health` returns `{ ok, version, time }` without touching the database, so polling never wakes it. A Sentry uptime monitor (live since 2026-12-01) calls it every 5 minutes and expects a 2xx response within 10 seconds (checks usually wake a cold function, which takes about 3 seconds). After 3 failures in a row (15 minutes down) it opens an issue in `with-soo` (environment `production`), and the alert **Email on every new issue** sends an email |
| Deep health | `GET /api/health?deep=1` with header `x-health-token` checks the database and Blobs (`503` with `failed: [...]` when one is down). Run it after every deploy, not on a timer: it wakes the database |
| Errors | Sentry project `with-soo` (organization `dayink`) for server and browser errors (`instrumentation.ts`, `instrumentation-client.ts`), live since 2026-12-01. `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` are set for the production context only. 10% of requests are traced. The alert **Email on every new issue** sends an email for each new issue. Browser stack traces stay minified until source maps are uploaded. Signed-out visits are not logged as errors |
| Logs | Netlify function logs, kept 24 h on the Free plan |
| Usage | Netlify credit usage emails (50/75/90/100 %), the Usage & billing page, and database compute on the Database page, checked daily |

### Where to look

Dashboard links are for the project `with-soo` in the team `jeongyeongyeon` (paths as of 2026-11-30).

| Question | Where, and what good looks like |
|---|---|
| Is the site up? | `curl https://with-soo.netlify.app/api/health` → `200 {"ok":true,...}` · the Sentry uptime monitor for `/api/health` shows each check |
| Which version is live? | [Deploys](https://app.netlify.com/projects/with-soo/deploys) shows the latest `main` commit as **Live**. (`version` in `/api/health` reads `COMMIT_REF`, which CLI deploys do not set, so it shows `dev` for now) |
| Are the database and photo store reachable? | `curl -H "x-health-token: $HEALTH_TOKEN" "https://with-soo.netlify.app/api/health?deep=1"` → `checks.database` and `checks.blobs` are `ok` |
| Does the main flow work end to end? | `npm run smoke` (or `node scripts/smoke.mjs https://with-soo.netlify.app`) → every step `ok`: health, Identity, demo start, fan app, photo wall, studio, leave demo. It starts a demo, so it wakes the database |
| Are requests failing? | [Manage → Functions](https://app.netlify.com/projects/with-soo/manage/server) lists runs and errors in the last 24 h per function; open **Next.js Server Handler** for its logs (24 h, filter by level, message or request id). From a terminal: `netlify logs --since 24h -l error` (the default window is 10 minutes; `-f` streams live) |
| Did the daily cleanup run? | Manage → Functions → **cleanup** (scheduled 18:00 UTC = 03:00 KST): one run a day without errors; it answers `{"removed":<n>}` |
| How much database time is used? | [Manage → Database](https://app.netlify.com/projects/with-soo/manage/database): compute in the last 24 h (GB-hours), bandwidth, storage, branches and backups. Free plan: 48 awake hours per billing period (Nov 29 – Dec 28); at half, decide on the paid plan |
| How many credits are left? | [Usage & billing](https://app.netlify.com/teams/jeongyeongyeon/billing/usage): credits, bandwidth, web requests and compute for this period; the balance is also in the dashboard header. All sites pause at 0 |
| Where are the photos? | [Manage → Blobs](https://app.netlify.com/projects/with-soo/manage/blobs), the store named by `UPLOADS_STORE`: `u/<user id>/…` for signed-in users, `sandbox/<id>/…` for demos (deleted with the sandbox) |
| Who has signed in? | [Manage → Users and sign-in](https://app.netlify.com/projects/with-soo/manage/identity): Identity users, the Google provider and roles (no one has `creator` in production) |
| Settings | [Keys and secrets](https://app.netlify.com/projects/with-soo/manage/keys) · [Notifications](https://app.netlify.com/projects/with-soo/manage/notifications) (deploy emails) · [Network](https://app.netlify.com/projects/with-soo/manage/network) (edge protection) |
| Are payments arriving? | Stripe Dashboard (test mode) → Workbench → Webhooks → the destination for `https://with-soo.netlify.app/api/webhooks/stripe` → event deliveries are `200`. Failed deliveries are retried by Stripe, and resending one is safe (events apply once) |
| Did CI pass? | GitHub → Actions → **CI**: `checks` on pull requests, `deploy` on `main`. While Actions minutes are used up, the output of `npm run release` stands in for it |
| Exceptions with stack traces | [Sentry issues](https://dayink.sentry.io/issues/?project=4512521351528448) for `with-soo`: title, stack trace, route and environment (`production` on the live site). From a terminal: `sentry issue list dayink/with-soo`. Previews and local runs send nothing unless the DSN is set there. Changing the browser DSN needs a deploy, because it is built into the bundle |

### Routine

- **After every deploy.** `npm run release` and the CI `deploy` job already run the smoke test and the deep health check. Then confirm Deploys shows the commit as **Live** and the Functions error count does not jump in the next hour.
- **Daily.** Check database compute and credits, and that the cleanup ran.
- **When something looks wrong.**
  1. Check `/api/health`.
  2. Read the function logs around the time of the report.
  3. Look at the last deploy. If it caused the problem, roll back (see Resilience), then fix forward.

## Resilience

- **Load test** (`scripts/load/k6-demo.js`, 2026-11-30, production, 50 virtual users for 2 minutes from one machine): 10,762 requests at 71 req/s; successful responses p50 151 ms, p95 484 ms; no function errors. About 26 % of requests failed at the network level (connection timeouts, TLS resets): Netlify's edge protection throttled the single source address and released it within minutes. Real traffic from a promotion arrives from many addresses; future tests should run distributed or at a lower per-source rate.
- **Rate limits** in the app (Postgres-backed): demo start 20/hour per IP (over the limit, visitors return to the sign-in page with a notice), writes 30/minute per user, uploads 20 per 10 minutes per user, checkout 5 per 10 minutes per user.
- **Idempotency.** Photo posts, lounge messages and challenge creation reuse a client request id, so a retried request never duplicates. Stripe webhooks are applied once per event. Two events for the same subscription that arrive at the same moment both land, and an older event never overwrites a newer state. A double click on **Try the demo** starts one demo.
- **Rollback.** Netlify → Deploys → choose a previous deploy → **Publish deploy** (instant, no credits). Migrations are additive only (expand → migrate → contract), so older code keeps working against a newer schema; the database itself is never rolled back.
- **Demo cleanup.** Expired sandboxes are removed by a daily scheduled function (18:00 UTC, up to 50 per run). A new demo start also removes at most 3, so starting stays fast. On removal, test-mode Stripe subscriptions a demo visitor started are cancelled, photos are deleted by key prefix, and database rows by cascade. Webhook events for users that no longer exist are acknowledged and skipped.
- **Sessions.** The browser restores the Identity session on load and refreshes the 1-hour token automatically; a server call or upload that still fails because the token expired is retried once after a refresh. An expired or tampered demo cookie is deleted on the next server request, so the visitor lands on the sign-in page instead of an empty app.

## Maintenance

- **Backups.** Netlify Database keeps on-schedule backups (3 days on the Free plan) plus a backup of the last published deploy. Restoring overwrites data, so it is the last resort after a rollback and a corrective migration.
- **Updates.** Dependabot opens grouped minor/patch PRs weekly; each runs the full CI before merge. Security patches are merged first.
- **Secrets.** `DEMO_SESSION_SECRET`, `CRON_SECRET`, `HEALTH_TOKEN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` are Netlify secret environment variables (`HEALTH_TOKEN` and `NETLIFY_AUTH_TOKEN` also as GitHub secrets). Rotating one = set the new value, redeploy.
- **On call.** Two team members (product/UI and infrastructure). Sentry emails go to the Sentry account owner (the infrastructure owner; the free plan has one user), who forwards them to the other member; the infrastructure owner handles deploys, rollbacks and Stripe.

## Limits to watch

| Limit | Value | What happens |
|---|---|---|
| Netlify credits | 3,300 at launch (coupon + monthly 300), 3,169 left on 2026-11-30 after 7 production deploys; production deploy 15, requests 2 per 10k, bandwidth 20/GB, compute 10/GB-hour | At 0 all sites pause → usage emails at 50/75/90 % |
| Database compute (Free) | 48 awake hours per billing period | Checked daily; at 50 % we decide on the paid plan |
| Upload size | 4 MB (functions accept ~4.5 MB of binary) | The browser shrinks photos to a 1280 px JPEG first. The server checks only the declared type and the size; content and dimension checks were deferred (2026-11-30) |
| Function time | 60 s (synchronous), 30 s (scheduled) | Cleanup processes at most 50 sandboxes per run |
