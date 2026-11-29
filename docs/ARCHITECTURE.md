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

1. **Demo visitor** — an HMAC-signed `withsoo_demo` cookie pointing at a live sandbox (24 h).
2. **Signed-in user** — Netlify Identity (`getUser()` from the `nf_jwt` cookie); first sign-in creates a `users` row.
3. Otherwise signed out. `src/proxy.ts` sends signed-out visitors to `/login` before any page renders (cookie presence only, no database), and every server function checks the viewer again.

## Demo sandboxes

"Try the demo" (`POST /api/demo`) creates a **sandbox**: a guest fan and a guest Soo, with a copy of a template fan's history (four photos, one note from Soo, one lounge message). The visitor can post a photo, send it to Soo, switch to Soo's studio, answer it, and switch back to see the note — the whole loop, alone.

Isolation is one rule, applied by `visibleAuthor()` in every query (`src/server/db/visibility.ts`):

- a demo visitor sees **sample personas + their own sandbox** only;
- a signed-in user sees **real users + sample personas** only.

Demo visitors and real users never see each other's photos, notes, likes, votes or lounge messages, and operational numbers (members, photos, votes) count real users only. A sandbox expires after 24 h; deleting it cascades through every row its guests wrote, and its photos are deleted by key prefix.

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
| Private photos | `GET /api/uploads/<key>` serves a photo only to people allowed to see it (owner, Soo for photos sent to her, members for lounge attachments); only public photos of real users or samples are CDN-cacheable |
| Upload forging | An attempt can only reference uploads under the viewer's own key prefix |
| Demo isolation | Signed cookie (HMAC-SHA256, `DEMO_SESSION_SECRET`); sandbox visibility rule; demo Soo can only answer sample or own-sandbox photos and cannot edit real challenges |
| Payments | Webhook signature verified; membership only from a paid checkout or subscription event; events applied idempotently and in order (an older event never overwrites a newer state); failed applies are retried by Stripe |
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
| `netlify/` | Database migrations and the daily cleanup function |
