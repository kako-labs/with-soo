# with soo — Architecture

**with soo** lets LOVE SOO's fans try the small everyday things Soo does (a comfort bowl, a slow walk, a note to yourself), share one photo of their own take, and get a personal note back from Soo. Circle members ($3.99/month) can send photos to Soo and talk in a members-only lounge.

Live: <https://with-soo.netlify.app> · Anyone can explore with **Try the demo** (no account) or sign in with Google.

## System

```mermaid
flowchart LR
  B[Browser<br/>Next.js client] -->|HTML, assets| CDN[Netlify CDN / Edge]
  CDN --> P[proxy.ts<br/>session-cookie check]
  P --> F[Next.js 16 server<br/>Netlify Functions]
  F -->|Drizzle ORM| DB[(Netlify Database<br/>Postgres)]
  F -->|photos| BL[(Netlify Blobs)]
  B -->|Google sign-in| ID[Netlify Identity]
  F -->|getUser| ID
  B -->|Checkout / portal| ST[Stripe test mode]
  ST -->|signed webhook| F
  CRON[Scheduled function<br/>daily 18:00 UTC] -->|POST /api/cron/cleanup| F
  F -. errors .-> SE[Sentry]
```

| Layer | Choice | Why |
|---|---|---|
| App | Next.js 16 (App Router, server functions), React 19, TypeScript strict | One codebase for the fan app, the members' lounge and Soo's studio |
| Hosting | Netlify (OpenNext adapter v5, Node 24) | Hackathon sponsor; serverless functions scale with traffic; global CDN |
| Data | Netlify Database (Postgres) + Drizzle ORM | Relational data with foreign keys; migrations ship with every deploy |
| Files | Netlify Blobs | Photos outlive any single server; separate stores for production and previews |
| Sign-in | Netlify Identity (Google) + signed demo cookie | No OAuth secrets in code; judges can explore without an account |
| Payments | Stripe (test mode) behind a `PaymentProvider` interface | Real checkout and billing portal; swappable for Extriver's PG after the hackathon |

## Who is using the app

`src/server/auth.ts` resolves the viewer for every request, in this order:

1. **Demo visitor** — an HMAC-signed `withsoo_demo` cookie pointing at a live sandbox (24 h). An expired or tampered cookie is deleted at the next server call, so the proxy stops treating the visitor as signed in.
2. **Signed-in user** — Netlify Identity (`getUser()` from the `nf_jwt` cookie). The first sign-in creates a `users` row; it is rewritten only when the name, email or role changes.
3. Otherwise signed out. `src/proxy.ts` sends signed-out visitors to `/login` before any page renders (cookie presence only, no database), and every server function checks the viewer again.

## Demo sandboxes

"Try the demo" (`POST /api/demo`) creates a **sandbox**: a guest fan and a guest Soo, with a copy of a template fan's history (four photos, one note from Soo, one lounge message). The visitor can post a photo, send it to Soo, switch to Soo's studio, answer it, and switch back to see the note — the whole loop, alone.

Isolation is one rule, applied by `visibleAuthor()` in every query (`src/server/db/visibility.ts`):

- a demo visitor sees **sample personas + their own sandbox** only;
- a signed-in user sees **real users + sample personas** only.

Demo visitors and real users never see each other's photos, notes, likes, votes or lounge messages. For signed-in accounts, operational numbers (members, photos, votes) count real users only. A sandbox expires after 24 h; deleting it cascades through every row its guests wrote, and its photos are deleted by key prefix.

In a demo, Soo's studio overview adds fixed sample business numbers marked **Sample** (`src/lib/studio-sample.ts`) on top of what the sandbox itself did, so the screen looks like a running service: six months of members, revenue at $3.99 per member, and photos and votes per challenge. A real creator sees real numbers only.

## Photos

1. **Shrunk in the browser.** Every photo is shrunk before upload (`src/components/compose/prepareImage.ts`): long side ≤1280 px, JPEG quality 0.78. It is redrawn on a canvas, so camera metadata (including GPS location) is dropped.
2. **Upload.** `POST /api/uploads` accepts JPEG, PNG or WebP up to 4 MB, 20 per 10 minutes per user. It stores the file in Netlify Blobs under the uploader's prefix: `u/<user id>/` or `sandbox/<id>/`.
3. **Access.** `GET /api/uploads/<key>` decides who may see a photo (`src/server/images.ts`):
   - **public** (`public, max-age=31536000, immutable`, served without looking up the viewer): a real user's community photo, or a real creator's cover on a published challenge;
   - **private** (`private, no-store`): the uploader; Soo for photos sent to her; Circle members for lounge attachments they can see; viewers in the same sandbox for a demo Soo's covers;
   - anyone else gets 404.

   A challenge cover counts only if it is the creator's own upload, so a cover cannot expose someone else's private photo.

The server trusts the declared file type and checks only the size. Checking the content and dimensions on the server was considered and deferred (2026-11-30).

## Data model

```mermaid
erDiagram
  sandboxes ||--o{ users : "guests"
  users ||--o{ attempts : posts
  users ||--o{ reactions : "writes (Soo)"
  users ||--o{ challenges : "creates (Soo)"
  users ||--o{ likes : gives
  users ||--o{ votes : casts
  users ||--o{ messages : writes
  users ||--o{ message_hearts : gives
  users ||--o{ subscriptions : has
  challenges ||--o{ attempts : "joined by"
  attempts ||--o{ attempts : "retry of"
  attempts ||--o{ reactions : receives
  attempts ||--o{ likes : receives
  attempts ||--o{ messages : "attached to"
  messages ||--o{ message_hearts : receives
  polls ||--o{ poll_options : offers
  poll_options ||--o{ votes : "chosen in"
  plans ||--o{ subscriptions : prices
```

- `users.kind`: `real` (Identity), `persona` (sample content, marked "Sample" on screen), `template` (demo source, never shown), `guest` (demo visitor).
- Circle membership is derived from `subscriptions` (active/trialing and not past the period end); only payment webhooks change paid subscriptions.
- Sample content (≈47 personas, 112 wall photos, starter challenges, lounge conversation) is inserted by a data migration, generated from `scripts/seed/`.
- Schema: `src/server/db/schema.ts`; migrations: `netlify/database/migrations/` (applied by Netlify before a production deploy is published).

## Security

| Concern | Control |
|---|---|
| Private photos | `GET /api/uploads/<key>` serves a photo only to people allowed to see it (see Photos); only real users' public photos and real creators' published covers are CDN-cacheable |
| Upload forging | An attempt or a challenge cover can only reference uploads under the viewer's own key prefix |
| Demo isolation | Signed cookie (HMAC-SHA256, `DEMO_SESSION_SECRET`); sandbox visibility rule; demo Soo can only answer sample or own-sandbox photos and cannot edit real challenges |
| Payments | Webhook signature verified; membership only from a paid checkout or subscription event; events applied idempotently and in order (an older event never overwrites a newer state, and two events for the same subscription arriving together both apply); failed applies are retried by Stripe |
| Abuse | Per-user and per-IP limits stored in Postgres (`rate_hits`): demo start 20/h/IP, writes 30/min, uploads 20/10 min, checkout 5/10 min; Netlify edge protection in front |
| Secrets | Only in Netlify environment variables (secret values) and GitHub secrets; none in the repository |

## Code map

| Path | Responsibility |
|---|---|
| `src/app/` | Pages, `/api/uploads`, `/api/demo`, `/api/webhooks/stripe`, `/api/health`, `/api/cron/cleanup` |
| `src/proxy.ts` | Redirect signed-out visitors before rendering |
| `src/server/actions.ts` | Server functions the screens call (check the viewer, rate-limit writes, delegate) |
| `src/server/reads.ts`, `writes.ts`, `catalog.ts` | Queries and writes, all filtered by `visibleAuthor()` |
| `src/server/auth.ts`, `session.ts`, `demo.ts` | Viewer resolution, signed demo cookie, sandbox lifecycle |
| `src/server/storage.ts`, `images.ts` | Netlify Blobs storage and photo access rules |
| `src/server/payments/`, `membership.ts` | Payment provider interface, Stripe implementation, webhook application |
| `src/components/`, `src/lib/` | Screens and client state |
| `src/components/shell/NetlifyBadgeSpace.tsx` | Detects the Free-plan "Powered by Netlify" badge (fixed bottom right, cannot be turned off) and sets `<html data-nl-badge="on">`. Bottom UI then adds `var(--nl-badge-space)` (64 px, `src/styles/additions.css`) to stay clickable |
| `src/lib/studio-sample.ts` | Sample business numbers for the demo studio |
| `netlify/` | Database migrations and the daily cleanup function |
