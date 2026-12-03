# with soo

**Try the little thing Soo did today. Share one photo of your version. Get a note back from Soo.**

with soo is a web app for the audience of [LOVE SOO](https://www.youtube.com/@lovesoostrong), a Korean creator in the US who shares cooking, eating, working out and starting again at 50. Fans join small, everyday challenges taken from Soo's own day: a comfort bowl, a slow walk, a note to yourself. Each fan shares their own version on a shared photo wall, and their attempts build up on a personal map. Circle members ($3.99/month, test price) can send their photos straight to Soo, who answers the ones that speak to her, and they can talk in a members-only lounge. Soo runs it all from her own studio: an overview of her members and revenue, an inbox of photos to answer, and a challenge editor.

Entry for **Extriver Hack the Audience 2026**. Creator: **LOVE SOO**. Built from scratch during the hackathon (first commit 2026-11-23).

**Live:** <https://with-soo.netlify.app>. Press **Try the demo, no account needed**, or sign in with Google.

## Submission at a glance

| Item | Where |
|---|---|
| Working prototype | <https://with-soo.netlify.app>, walked through in the [five-minute tour](#a-five-minute-tour) below |
| Demo video (2:52) | <https://youtu.be/DHpnxmKUonA>. Chapters and how it was made: [Demo video](docs/DEMO_VIDEO.md) |
| Pitch deck (12 slides, PDF) | [with-soo-pitch-deck.pdf](docs/with-soo-pitch-deck.pdf) |
| Audience research | [Audience research](docs/AUDIENCE.md): what Soo makes and says, what her fans write, and how each finding shaped the product |
| Business model | [Business model](docs/BUSINESS.md): who pays and why, pricing, unit economics, costs, growth loop, competitors, risks |
| Technical docs | [Architecture](docs/ARCHITECTURE.md): system, data model, demo sandboxes, photo privacy, security. [Operations (DevOps)](docs/OPERATIONS.md): scaling, CI/CD, monitoring, resilience, maintenance, limits |
| Source code | This repository, under the MIT License ([License](#license)). It [runs locally](#run-it-locally) with no accounts or keys |
| Creator | LOVE SOO ([YouTube](https://www.youtube.com/@lovesoostrong)) |

Also: [Changelog](docs/CHANGELOG.md) (production deploys) · 한국어 안내: [README.ko.md](README.ko.md) · 인계 메모: [HANDOFF.md](HANDOFF.md)

## A five-minute tour

The demo is a private sandbox that lasts 24 hours. It starts with a sample fan's history (four photos, one note from Soo, one lounge message) and Circle membership. Nothing you do there is visible to real users, and real users' activity is not visible to you.

1. **Today with Soo.** Today's challenge, with photos from other fans who tried it. **How to make it** shows the steps and a prep list (some items link to a shop). The starter challenges offer two ways in: a small version, or Soo's way.
2. **Share my photo.** Take a photo or choose one, write a line about how it went, and choose who can see it: **Just me** or **Share with our table**. Letting Soo feature it in a YouTube review is a separate, optional checkbox. As a Circle member you can also send it to Soo.
3. **Our little moments.** The shared photo wall. Filter it by challenge and like other fans' photos.
4. **My story.** Your attempts on a personal map. Each try is a photo on the map, retries of the same challenge are linked, and Soo's notes appear on it.
5. **Soo's Circle.** The membership page and the photos you sent to Soo. **Leave Circle** and join again to see the Stripe checkout (test mode: card `4242 4242 4242 4242`, any future date, any CVC; no real charge). The **lounge** is the members-only chat, with Soo's question pinned at the top.
6. **Soo's studio (demo)**, at the bottom of the fan app. Switch to Soo's side of the same sandbox:
   - **Overview:** revenue, members and weekly photos. In the demo these are sample numbers, marked **Sample**.
   - **Inbox:** the photos fans sent, as a card stack. Flip to the fan's previous try, write a note, send it, and the next card comes up.
   - **Challenges:** create, schedule or publish a challenge, with a preview of the fan's card.
7. Switch back to the fan app and find Soo's note on your map.

Google sign-in works on the live site only. A signed-in account is a real user: it sees real users' photos and the sample community, never demo visitors.

## How it is built

Next.js 16 (App Router) and React 19 in TypeScript, on Netlify: CDN, serverless functions, Netlify Database (Postgres, via Drizzle ORM), Netlify Blobs for photos, and Netlify Identity for Google sign-in. Payments go through Stripe in test mode behind a provider interface, so a different payment provider can replace it after the hackathon. Sentry tracks server and browser errors.

Operations, in short:

- **Scaling.** Stateless functions that scale with traffic and a CDN for static files. Load test: 50 virtual users for 2 minutes reached 71 requests per second, with p95 484 ms and no function errors.
- **CI/CD.** Every pull request runs type checks, lint, 134 tests (each on an in-memory Postgres with all migrations) and a build. A merge to `main` deploys to production and runs a smoke test.
- **Monitoring.** A health endpoint that never wakes the database, a deep health check after every deploy, function logs and usage alerts. Sentry tracks errors and runs an uptime check every 5 minutes; both send an email for every new issue. See [Operations](docs/OPERATIONS.md#monitoring).
- **Resilience.** Rate limits, idempotent writes and webhooks, instant rollback, additive-only migrations and scheduled database backups.

Details: [Architecture](docs/ARCHITECTURE.md) · [Operations](docs/OPERATIONS.md).

## Run it locally

No Netlify account and no keys are needed. `netlify dev` runs the app with a local Postgres and local photo storage.

Requirements: Node.js 24 and the Netlify CLI.

```bash
git clone https://github.com/kako-labs/with-soo.git
cd with-soo
npm i -g netlify-cli
npm ci
netlify dev                           # http://localhost:8888
```

The first time, and whenever migrations are added, run this in a second terminal while `netlify dev` is running. It creates the tables and the sample community:

```bash
netlify database migrations apply
```

Then open <http://localhost:8888> and press **Try the demo**. The whole tour above works locally, except for two things that need accounts:

- **Google sign-in.** To act as a signed-in user instead, put `DEV_FAKE_IDENTITY=you@example.com` in `.env`.
- **Stripe checkout.** The demo already starts as a Circle member, so members' features work without it. To try checkout, put your own Stripe test-mode `STRIPE_SECRET_KEY` and `STRIPE_PRICE_CIRCLE` in `.env` (see `.env.example`).

For the team: `netlify link` (choose `with-soo`) loads the project's test keys into `netlify dev`.

- Checks:

  ```bash
  npx next typegen && npx tsc --noEmit
  npm run lint
  npm test          # Vitest; each test file starts its own in-memory Postgres
  npm run build
  ```

- Schema changes: edit `src/server/db/schema.ts`, run `npm run db:generate`, and commit the generated folder under `netlify/database/migrations/`. Migrations that are already deployed must never be edited or deleted.

## Code map

| Path | Responsibility |
|---|---|
| `src/app/` | Pages (fan app, lounge, studio, login) and API routes (`/api/uploads`, `/api/demo`, `/api/webhooks/stripe`, `/api/health`, `/api/cron/cleanup`) |
| `src/components/` | Screens: Today, challenge, compose, Together wall, My story map, Circle, lounge, studio |
| `src/server/` | Server functions, queries and writes (all filtered by the visibility rule), auth, demo sandboxes, photo storage and access, payments |
| `netlify/` | Database migrations and the daily cleanup function |
| `scripts/` | Sample-content generator, smoke test, release script, load test |

## Credits and content use

- **Photos of Soo:** thumbnails from LOVE SOO's official YouTube videos (`pIykyhR2Jgs`, `uSPjNhQhY2w`, `oc43LS9lqLE`), used in this hackathon entry as permitted by the organizers.
- **Sample community:** the fans, their words and the lounge conversation are fictional and marked **Sample** in the app. Their 112 photos are from [Pexels](https://www.pexels.com/license/).
- **Food and scene photos:** [Unsplash](https://unsplash.com/license).
- **Fonts:** DM Sans and DM Serif Display ([SIL Open Font License](https://openfontlicense.org/)).
- **Shop links** in prep lists are placeholder searches tagged `utm_source=withsoo`. There is no affiliate agreement yet.
- **Team:** Hohyeon Song (product and UI) and Gyeongyeon Jeon (infrastructure).

## License

The code is under the [MIT License](LICENSE). The photos, thumbnails and fonts listed above are not covered by it: they keep the terms given for each.
