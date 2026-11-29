# with soo — Operations

How the service stays up, ships changes and is watched. Items are configured in this repository or in the Netlify / GitHub / Stripe dashboards as stated; anything not live yet is marked **(pending)**.

## Scaling

- **Stateless servers.** Sessions live in cookies (Netlify Identity, signed demo cookie), photos in Netlify Blobs, data in Netlify Database. Netlify runs the Next.js server as functions that scale with concurrent requests; nothing is pinned to one machine.
- **CDN first.** Netlify's edge stores every static file: hashed Next.js bundles are served `public, max-age=31536000, immutable`; sample photos under `/assets` are recompressed (long side ≤1200 px) and served `public, max-age=86400, stale-while-revalidate=604800` (`netlify.toml`); public user photos from `/api/uploads` are served `public, max-age=31536000, immutable`, private ones `private, no-store`.
- **Database.** Postgres on Netlify Database. On the current Free plan it runs at a fixed 1 compute unit and sleeps after 5 minutes idle. Before a creator promotion we move to a paid plan, which enables auto-scaling (up to 4 CU on Personal, 16 on Pro) and removes the monthly compute cap.

## CI/CD

| Stage | What runs | Where |
|---|---|---|
| Pull request | `next typegen` → `tsc --noEmit` → ESLint → Vitest (121 tests, each file on an in-memory Postgres with all migrations) → `next build` | `.github/workflows/ci.yml` (`checks`) |
| Merge to `main` | checks → `netlify deploy --build --prod` → smoke test → deep health check | `.github/workflows/ci.yml` (`deploy`) |
| Database migrations | Applied by Netlify immediately before the new deploy is published; a failed migration blocks publishing | `netlify/database/migrations/` |
| Dependencies | Dependabot weekly, minor and patch updates only | `.github/dependabot.yml` |

The production smoke test (`scripts/smoke.mjs`) checks health and the Netlify Identity endpoint (Google sign-in), starts a demo, opens the fan app, the photo wall and Soo's studio, and leaves the demo.

There are no per-PR preview deploys: Netlify builds private organization repositories from Git only on paid plans, so deploys run from CI with the Netlify CLI. Changes are previewed locally with `netlify dev` (local Postgres, same migrations); creator flows are exercised through a demo sandbox's Soo.

> **Note (Nov 30 – Dec 2):** the organization's GitHub Actions minutes ran out for the month. Until they reset, the same pipeline runs locally with `npm run release` (`scripts/release.mjs`): it only deploys a clean `main` that equals `origin/main`, then runs the same checks, deploy, smoke test and deep health check.

## Monitoring

| Signal | Setup |
|---|---|
| Uptime | `GET /api/health` (no database access, so polling never wakes the database). **(pending)** external uptime monitor polling every 5 minutes and emailing both team members |
| Deep health | `GET /api/health?deep=1` with header `x-health-token` checks the database and Blobs; run once after every deploy |
| Errors | Sentry for server and browser errors (`instrumentation.ts`, `instrumentation-client.ts`), switched on by `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` **(pending: DSN)**. Signed-out visits are not logged as errors |
| Logs | Netlify function logs and Observability (24 h on the Free plan); `netlify logs --since 1h -l error` |
| Usage | Netlify credit usage emails (50/75/90/100 %) and the Usage & billing page; database compute hours checked daily |

## Resilience

- **Load test** (`scripts/load/k6-demo.js`, 2026-11-30, production, 50 virtual users for 2 minutes from one machine): 10,762 requests at 71 req/s; successful responses p50 151 ms, p95 484 ms; no function errors. About 26 % of requests failed at the network level (connection timeouts, TLS resets): Netlify's edge protection throttled the single source address and released it within minutes. Real traffic from a promotion arrives from many addresses; future tests should run distributed or at a lower per-source rate.
- **Rate limits** in the app (Postgres-backed): demo start 20/hour per IP (over the limit, visitors return to the sign-in page with a notice), writes 30/minute per user, uploads 20 per 10 minutes per user, checkout 5 per 10 minutes per user.
- **Idempotency.** Photo posts, lounge messages and challenge creation reuse a client request id, so a retried request never duplicates; Stripe webhooks are applied once per event and in order.
- **Rollback.** Netlify → Deploys → choose a previous deploy → **Publish deploy** (instant, no credits). Migrations are additive only (expand → migrate → contract), so older code keeps working against a newer schema; the database itself is never rolled back.
- **Demo cleanup.** Expired sandboxes are removed when a new demo starts and by a daily scheduled function (18:00 UTC): test-mode Stripe subscriptions a demo visitor started are cancelled, photos are deleted by key prefix, and database rows by cascade. Webhook events for users that no longer exist are acknowledged and skipped.
- **Sessions.** The browser restores the Identity session on load and refreshes the 1-hour token automatically; a server call or upload that still fails because the token expired is retried once after a refresh.

## Maintenance

- **Backups.** Netlify Database keeps on-schedule backups (3 days on the Free plan) plus a backup of the last published deploy. Restoring overwrites data, so it is the last resort after a rollback and a corrective migration.
- **Updates.** Dependabot opens grouped minor/patch PRs weekly; each runs the full CI before merge. Security patches are merged first.
- **Secrets.** `DEMO_SESSION_SECRET`, `CRON_SECRET`, `HEALTH_TOKEN`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` are Netlify secret environment variables (`HEALTH_TOKEN` and `NETLIFY_AUTH_TOKEN` also as GitHub secrets). Rotating one = set the new value, redeploy.
- **On call.** Two team members (product/UI and infrastructure). Uptime and Sentry alerts go to both once those are live; the infrastructure owner handles deploys, rollbacks and Stripe.

## Limits to watch

| Limit | Value | What happens |
|---|---|---|
| Netlify credits | 3,300 at launch (coupon + monthly 300); production deploy 15, requests 2 per 10k, bandwidth 20/GB, compute 10/GB-hour | At 0 all sites pause → usage emails at 50/75/90 % |
| Database compute (Free) | 48 awake hours per billing period | Checked daily; at 50 % we decide on the paid plan |
| Upload size | 4 MB (functions accept ~4.5 MB of binary) | Browser shrinks photos to 1280 px first |
| Function time | 60 s (synchronous), 30 s (scheduled) | Cleanup processes at most 50 sandboxes per run |
