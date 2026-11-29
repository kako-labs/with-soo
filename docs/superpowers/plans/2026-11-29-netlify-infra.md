# Netlify Production Infrastructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the temporary SQLite/local-file/demo-cookie layer with a production-style Netlify stack (Netlify Database, Blobs, Identity, Stripe test mode, CI/CD, monitoring) while keeping every existing screen working.

**Architecture:** One Postgres schema (Drizzle 1.0 beta on Netlify Database) holds real users, persona sample content and per-visitor demo sandboxes; a single visibility helper keeps sandboxes isolated. `src/server/auth.ts` resolves the viewer from a signed demo cookie first, then Netlify Identity. Screens keep calling the same `src/server/actions.ts` exports; only `joinCircle`/`leaveCircle` change their return value.

**Tech Stack:** Next.js 16.4.6 (OpenNext adapter v5 on Netlify), React 19.3, TypeScript strict, `drizzle-orm`/`drizzle-kit` `1.0.0-beta.22`, `@netlify/database` 2.x, `@netlify/database-dev`, `@netlify/identity` 2.x, `@netlify/blobs` 11.x, `stripe` 23.x, `@sentry/nextjs` 11.x, Vitest 4, GitHub Actions, npm.

**Spec:** `docs/superpowers/specs/2026-11-29-netlify-infra-design.md` (read it first; section numbers below refer to it).

## Global Constraints

- Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code (AGENTS.md).
- Node 24 everywhere (`.nvmrc` `24`, Netlify `NODE_VERSION=24`, CI `node-version: 24`).
- `drizzle-orm` and `drizzle-kit` pinned to exactly `1.0.0-beta.22`. Never run `drizzle-kit push` or `drizzle-kit migrate` against a Netlify-hosted DB. Migrations live in `netlify/database/migrations/` and are never edited or deleted once committed to `main`.
- Upload limit `4 * 1024 * 1024` bytes; types `image/jpeg`, `image/png`, `image/webp`.
- Demo sandbox lifetime 24 hours. Demo cookie `withsoo_demo`, HMAC-SHA256 with env `DEMO_SESSION_SECRET`, `HttpOnly; Secure; SameSite=Lax; Path=/`.
- Plan `circle-monthly`, 399 cents USD, monthly.
- Challenge scheduling dates use Asia/Seoul (`koreanDate`, `isCalendarDate` in `src/lib/challenge-catalog.ts`).
- Nothing may wake the DB on a timer more than once per day. `GET /api/health` must not touch the DB; only `?deep=1` with header `x-health-token: $HEALTH_TOKEN` may.
- Keep every `src/server/actions.ts` export name and input shape. Only `joinCircle()` and `leaveCircle()` change to return `Promise<{ redirect: string | null }>`.
- Operational counts (Overview members/photos/votes) count `users.kind = 'real'` only.
- Do not change visual design or copy of existing screens beyond the integration points listed in Task 9.
- UI copy English, code comments English. Commit messages `type: 한국어 설명` (e.g. `feat: 데모 샌드박스 추가`), no `Co-Authored-By` trailer, never `--no-verify`.
- Work on branch `infra/netlify`; open PRs to `main`. Do not push directly to `main` (each production deploy costs 15 credits).

## Review Focus

1. A visitor returns after 24h with a `withsoo_demo` cookie whose sandbox is gone: treated as signed out and sent to `/login`, never a 500. → Task 4 test `expired sandbox cookie resolves to no viewer`.
2. Netlify Identity's 1-hour `nf_jwt` expires mid-session: the client refreshes once and retries before redirecting, and an unsent compose draft survives. → Task 9 test `withSessionRetry refreshes once then retries`.
3. Stripe events arrive duplicated or out of order (`customer.subscription.updated` before `checkout.session.completed`): membership ends up correct and idempotent. → Task 12 tests.
4. A user attaches someone else's upload by forging `/api/uploads/u/<otherUserId>/<file>`: rejected. → Task 6 test `addAttempt rejects an upload owned by another user`.
5. "Try the demo" double-clicked or opened in two tabs: a still-valid demo cookie is reused instead of creating a second sandbox; the per-IP limit stops floods. → Task 8 tests.

---

## Day 1 (11/30): database and server layer

### Task 1: Netlify Database client and test harness

**Files:**
- Modify: `package.json`, `package-lock.json`, `drizzle.config.ts`, `next.config.ts`
- Create: `.nvmrc`, `src/server/db/client.ts`, `tests/helpers/db.ts`, `tests/db-connection.test.ts`
- Replace: `src/server/db/index.ts`

**Interfaces:**
- Produces: `type Db` (Drizzle Postgres database with `schema`), `getDb(): Db` (module-scope singleton, production uses `drizzle-orm/netlify-db`), `setDbForTests(db: Db | null): void`, test helper `startTestDb(): Promise<{ db: Db; reset(): Promise<void>; stop(): Promise<void> }>` that starts `NetlifyDB` from `@netlify/database-dev` and applies `netlify/database/migrations`.

- [ ] **Step 1:** Install: `npm i @netlify/database drizzle-orm@1.0.0-beta.22 && npm i -D drizzle-kit@1.0.0-beta.22 @netlify/database-dev`. Remove `better-sqlite3`, `@types/better-sqlite3` from `package.json`; remove `serverExternalPackages` from `next.config.ts`. Add `.nvmrc` with `24`.
- [ ] **Step 2:** `drizzle.config.ts`: `dialect: "postgresql"`, `schema: "./src/server/db/schema.ts"`, `out: "netlify/database/migrations"`. Keep `src/server/db/schema.ts` as an empty placeholder export for now.
- [ ] **Step 3: Write the failing test** `tests/db-connection.test.ts`:

```ts
test("test database answers a query", async () => {
  const { db, stop } = await startTestDb();
  const rows = await db.execute(sql`select 1 as one`);
  expect(rows.rows?.[0] ?? rows[0]).toMatchObject({ one: 1 });
  await stop();
});
```

- [ ] **Step 4:** Run `npx vitest run tests/db-connection.test.ts` → FAIL (helper missing).
- [ ] **Step 5:** Implement `client.ts` (`drizzle({ schema })` from `drizzle-orm/netlify-db`) and the test helper (`new NetlifyDB()` → `start()` → `applyMigrations("netlify/database/migrations")` → Drizzle client over the returned URL). **Decision rule:** if `drizzle-orm/netlify-db` does not exist in beta.22 or cannot take an explicit connection string, use `drizzle-orm/node-postgres` with `new pg.Pool({ connectionString: getConnectionString() })` from `@netlify/database` in production and the `NetlifyDB` URL in tests; if `@netlify/database-dev` fails under Vitest, use `@electric-sql/pglite` + `drizzle-orm/pglite` and apply the same SQL files in order. Record which path was taken in the commit message body.
- [ ] **Step 6:** Run the test → PASS. Run `npx tsc --noEmit` (other files will fail until Task 5; only `src/server/db/*` and the new test must be clean).
- [ ] **Step 7:** Commit `chore: Netlify Database 연결과 테스트 DB 준비`.

### Task 2: Schema and first migration

**Files:**
- Replace: `src/server/db/schema.ts`
- Create: `netlify/database/migrations/<generated>_init/migration.sql` (via `drizzle-kit generate --name init`), `tests/schema.test.ts`
- Delete: `drizzle/` (old Postgres + `drizzle/sqlite/`), `src/server/db/sqlite.ts`, `src/server/db/seed.ts`, `scripts/import-pglite.ts`, `tests/import-pglite.test.ts`, `tests/db.test.ts`

**Interfaces:**
- Produces Drizzle tables exactly as spec §6-2: `sandboxes`, `users`, `challenges`, `attempts`, `reactions`, `likes`, `polls`, `pollOptions`, `votes`, `messages`, `messageHearts`, `plans`, `subscriptions`, `paymentEvents`, `rateHits`. Enums as text with check constraints: `users.kind in ('real','persona','template','guest')`, `users.role in ('fan','creator')`, `attempts.visibility in ('private','community')`, `attempts.path in ('soo','pantry','little')`, `challenges.status in ('draft','scheduled','live')`, `subscriptions.provider in ('stripe','demo','extriver')`, `subscriptions.status in ('active','trialing','past_due','canceled','incomplete')`.
- Key choices fixed here: `attempts.id`, `challenges.id`, `users.id`, `messages.id` are `text` (seed keeps mock ids; new rows use `randomUUID()`); `sandboxes.id` uuid text; check `(kind = 'guest') = (sandbox_id is not null)`; `reactions` unique `(attempt_id, creator_id)`; all user-owned FKs `on delete cascade`; `messages.attempt_id on delete set null`.

- [ ] **Step 1: Write failing tests** in `tests/schema.test.ts`:
  - `deleting a sandbox removes its guests and everything they wrote` — insert sandbox, guest fan, guest creator, attempt, reaction, like, vote, message, heart, challenge, subscription; delete sandbox; every table count for those ids is 0.
  - `a guest without a sandbox is rejected` — insert `kind:'guest', sandboxId:null` → rejects.
  - `two creators can each leave one note on the same attempt` — two reactions with different `creatorId` succeed; a second one for the same pair violates the unique constraint.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Write the schema; run `npx drizzle-kit generate --name init`; confirm the output folder is `netlify/database/migrations/<prefix>_init/migration.sql`.
- [ ] **Step 4:** Run `npx vitest run tests/schema.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat: Postgres 스키마와 첫 마이그레이션`.

### Task 3: Persona sample content as a seed migration

**Files:**
- Create: `scripts/seed/personas.ts` (normalized dataset), `scripts/seed/generate-seed-sql.ts`, `netlify/database/migrations/<generated>_seed_examples/migration.sql` (folder via `npx drizzle-kit generate --custom --name seed_examples`, SQL written by the script), `tests/seed.test.ts`
- Modify: `package.json` script `"db:seed-sql": "tsx scripts/seed/generate-seed-sql.ts"`

**Interfaces:**
- Consumes: `src/lib/mock/{wall,community,studio,chat,circle,challenges}.ts` (read once by the script).
- Produces in the DB: persona users (`kind:'persona'`), one persona creator `soo-sample` (role `creator`), template user `olivia` (`kind:'template'`, Circle member via `provider:'demo'` subscription) with the four attempts, one note and one lounge message from today's `src/server/db/seed.ts`; starter challenges `comfort`, `walk`, `note` (`is_starter:true`, `creator_id:'soo-sample'`); poll `next-1` with options `walk`, `note`; plan `circle-monthly` (399, `usd`, `month`).

- [ ] **Step 1: Write failing tests** `tests/seed.test.ts` (apply all migrations to a test DB):
  - `each persona has one name, one city and one color`.
  - `wall photos are community attempts`: 112 attempts whose ids start with `w` all have `visibility:'community'`.
  - `every attempt sent to the creator belongs to a Circle persona` (active `demo` subscription).
  - `the template user is never a persona`: `olivia.kind === 'template'` and owns exactly 4 attempts.
  - `starter challenges are live and locked`: ids `comfort|walk|note`, `status:'live'`, `is_starter:true`.
  - `seed is idempotent`: running the seed SQL a second time changes no row counts.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Build `personas.ts` with these normalization rules (spec §6-3): group wall seeds by `name` → one persona per name using the first seed's `place` and `color`; add the 9 Today posts' authors (`community.ts` `posts`) as personas with their posts as community attempts; Studio requests = for each (persona, challenge) group, the newest attempt gets `sent_to_creator:true` unless the group index `% 3 === 2` (mirrors `buildInboxSamples`); `presetNote` and wall `soo:true` become reactions by `soo-sample`; Elaine's "just with Soo" sample becomes a `private` sent attempt; ~2/3 of personas get an active `demo` subscription (all senders must). Dates: `now() - interval '<daysAgo> days'`. Lounge sample messages from `chat.ts` keep their `hearts` as `seed_heart_count`; wall `likes` become `seed_like_count`.
- [ ] **Step 4:** Implement the generator (plain `INSERT ... ON CONFLICT DO NOTHING`, one statement per table, properly escaped literals); run `npm run db:seed-sql`.
- [ ] **Step 5:** Run tests → PASS. Commit `feat: 예시 콘텐츠를 시드 마이그레이션으로`.

### Task 4: Viewer resolution (demo cookie, Netlify Identity, dev switch)

**Files:**
- Create: `src/server/session.ts`, `tests/auth.test.ts`
- Replace: `src/server/auth.ts`
- Modify: `package.json` (`npm i @netlify/identity`)

**Interfaces:**
- Produces:
  - `type Viewer = { id: string; name: string; role: "fan" | "creator"; kind: "real" | "guest"; sandboxId: string | null }`
  - `class NotSignedInError extends Error` (message `"Not signed in"`), `class ForbiddenError extends Error`
  - `getViewer(): Promise<Viewer | null>`, `currentUser(): Promise<Viewer>` (throws `NotSignedInError`), `requireCreator(): Promise<Viewer>` (throws `ForbiddenError`)
  - `session.ts`: `signDemoCookie(v: { sandboxId: string; as: "fan" | "creator" }): string`, `readDemoCookie(raw: string | undefined): { sandboxId: string; as: "fan" | "creator" } | null`, `DEMO_COOKIE = "withsoo_demo"`.
- Resolution order (spec §7-1): valid demo cookie whose sandbox exists and `expires_at > now()` → that sandbox's guest fan or guest creator; else `getUser()` from `@netlify/identity` → upsert `users` row by `identity_id` (`kind:'real'`, name from `user_metadata.full_name` or email local part, `role:'creator'` iff `user.roles` includes `creator`, synced every call); else when `NODE_ENV !== "production"` and `DEV_FAKE_IDENTITY` is set → same upsert with a fake identity id `dev:<email>`; else `null`.

- [ ] **Step 1: Write failing tests** (mock `next/headers` cookies and `@netlify/identity` `getUser`):
  - `a tampered demo cookie is ignored`.
  - `expired sandbox cookie resolves to no viewer` (Review Focus 1).
  - `the demo cookie wins over a signed-in Identity user, and clearing it returns the real account`.
  - `an Identity user is created once and gets creator only with the creator role`.
  - `DEV_FAKE_IDENTITY is ignored in production`.
  - `currentUser throws NotSignedInError when nobody is signed in`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (`node:crypto` `createHmac`/`timingSafeEqual`). **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: 데모 쿠키와 Netlify Identity로 사용자 확인`.

### Task 5: Read actions on the new schema with sandbox visibility

**Files:**
- Create: `src/server/db/visibility.ts`, `src/server/membership.ts`, `tests/visibility.test.ts`
- Modify: `src/server/actions.ts` (read functions), `src/server/catalog.ts`, `src/lib/types.ts`
- Port: `tests/studio-queue.test.ts`, `tests/challenges.test.ts`, `tests/fan-history.test.ts` to the test DB helper

**Interfaces:**
- Produces:
  - `visibleAuthor(viewer: Viewer): SQL` — `users.kind <> 'template'` AND (`users.sandbox_id is null` OR `= viewer.sandboxId`) AND (personas allowed unless `SHOW_PERSONAS === "false"`).
  - `realOnly(): SQL` — `users.kind = 'real'`.
  - `isMember(userId: string, now?: Date): Promise<boolean>` — active/trialing subscription with `current_period_end > now`.
  - `pickNote(notes: { creatorId: string; creatorKind: string; creatorSandboxId: string | null; text: string }[], viewer: Viewer): string | undefined` — priority viewer's sandbox creator > real creator > persona creator.
  - `PreviewState` gains `poll: { id: string; question: string; options: { id: string; label: string; image: string }[] } | null`; `circle` now comes from `isMember`.
  - `StudioRecord.id` is `local:<attemptId>` for every record; `sample: true` when the author is a persona.
- Ported functions keep their signatures: `loadState`, `loadCreatorQueue`, `loadStudioStats` (real-only counts per Global Constraints), `loadStudioChallenges`, `loadChannel`, `activeChallenges`.

- [ ] **Step 1: Write failing tests** `tests/visibility.test.ts` (two sandboxes A and B created directly in the DB, plus one real user):
  - `sandbox A never sees B's attempts, likes, votes, messages, hearts, notes or challenges` (assert on `loadState`, `loadChannel`, `loadCreatorQueue`, `activeChallenges` output for A).
  - `like counts shown to A exclude B's likes`.
  - `real users never see guest content`.
  - `Overview counts only real users` — personas and guests excluded from `members`, `photos`, `votes`.
  - `the viewer's own demo creator note beats the persona note`.
  - `the template user's rows appear nowhere`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; every query joins `users` on the author and applies `visibleAuthor`. **Step 4:** Run new + ported tests → PASS.
- [ ] **Step 5:** Commit `feat: 샌드박스 가시성 규칙으로 읽기 함수 이식`.

### Task 6: Write actions on the new schema

**Files:**
- Modify: `src/server/actions.ts` (write functions), `src/server/catalog.ts`
- Port: `tests/actions.test.ts`, `tests/fan-retries.test.ts`

**Interfaces:**
- Consumes: `currentUser`, `requireCreator` (Task 4), `visibleAuthor`, `isMember` (Task 5).
- Keeps signatures: `toggleLike(postId)`, `castVote(optionId)` (writes to the open poll; rejects unknown option), `addAttempt(input)`, `sendReply(recordId, text)`, `saveStudioChallenge(input)`, `deleteStudioChallenge(id)`, `toggleMessageHeart(messageId)`, `sendMessage(input)`. `requestId` idempotency behavior unchanged.
- New rules: `addAttempt` accepts `image` = `/assets/...` or `/api/uploads/<key>` where `<key>` starts with `u/<viewer.id>/` (real) or `sandbox/<viewer.sandboxId>/` (guest), stores `image_key`; `sent_to_creator` only if `isMember`; `sendReply` only on attempts visible to the creator with `sent_to_creator`; challenges created by a guest creator carry that creator; `is_starter` challenges cannot be edited or deleted; `sendMessage` stores `attempt_id` of the viewer's own attempt with that image.

- [ ] **Step 1: Write failing tests** (beyond the ported ones):
  - `addAttempt rejects an upload owned by another user` (Review Focus 4).
  - `a guest creator cannot reply to a real fan's attempt` (not visible → `Unknown record`).
  - `starter challenges cannot be edited or deleted`.
  - `castVote changes the vote within the open poll`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** `npx vitest run` → all PASS, `npx tsc --noEmit` clean except UI files touched in Task 9.
- [ ] **Step 5:** Commit `feat: 쓰기 함수를 새 스키마로 이식`.

## Day 2 (12/1): demo, photos, login, first deploy

### Task 7: Photos on Netlify Blobs with access control

**Files:**
- Replace: `src/server/storage.ts`, `src/app/api/uploads/route.ts`
- Delete: `src/app/api/uploads/[name]/route.ts`
- Create: `src/app/api/uploads/[...key]/route.ts`, `src/server/images.ts`, `tests/uploads.test.ts`
- Modify: `package.json` (`npm i @netlify/blobs`)

**Interfaces:**
- Produces:
  - `saveImage(data: Uint8Array, type: string, viewer: Viewer): Promise<{ key: string; url: string }>` — key `u/<viewer.id>/<uuid>.<ext>` or `sandbox/<sandboxId>/<uuid>.<ext>`; url `/api/uploads/<key>`; store `getStore({ name: process.env.UPLOADS_STORE ?? "uploads-preview", consistency: "strong" })`.
  - `readImage(key: string): Promise<{ body: ReadableStream | ArrayBuffer; type: string } | null>`, `deleteImagesByPrefix(prefix: string): Promise<number>`.
  - `imageAccess(viewer: Viewer | null, key: string): Promise<"public" | "private" | null>` — public if any visible attempt with that key is `community`; private if the viewer owns it, or is a creator who can see a `sent_to_creator` attempt with it, or is a Circle member who can see a lounge message attached to it; else null. A key with no attempt yet is private to its uploader (prefix match).
  - `GET` returns 200 with `Cache-Control: public, max-age=31536000, immutable` (public) or `private, no-store` (private); 404 otherwise. `POST` enforces 4 MB and types (413/415), requires a viewer (401).

- [ ] **Step 1: Write failing tests** (mock `@netlify/blobs` with an in-memory `Map`):
  - `a private photo is 404 for another fan and 200 for its owner`.
  - `a lounge attachment is visible to members who can see the message`.
  - `a photo from sandbox A is 404 inside sandbox B`.
  - `uploads over 4 MB are refused with 413`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: Netlify Blobs 사진 저장과 접근 제어`.

### Task 8: Demo sandbox lifecycle

**Files:**
- Create: `src/server/demo.ts`, `src/server/rate-limit.ts`, `src/app/api/demo/route.ts`, `src/app/api/demo/view/route.ts`, `tests/demo.test.ts`

**Interfaces:**
- Produces:
  - `startDemo(): Promise<{ sandboxId: string; fanId: string; creatorId: string }>` — in one transaction: create sandbox (`expires_at = now() + 24h`), guest fan "Guest" (Circle member via `provider:'demo'`, period end = sandbox expiry), guest creator "Soo (demo)", clone the template user's attempts (new ids, keep relative dates and parent links), its note (re-authored by the guest creator) and its lounge message.
  - `cleanupExpiredSandboxes(limit = 50): Promise<number>` — delete Blobs under `sandbox/<id>/` then the sandbox rows; also delete `rate_hits` older than 1 day.
  - `hit(bucket: string, limit: number, windowSeconds: number): Promise<boolean>` — upsert into `rate_hits`, returns `false` when over the limit.
  - `POST /api/demo`: if a valid demo cookie exists → reuse it; else `hit("demo:" + ip, 5, 3600)` (429 when false) → `cleanupExpiredSandboxes(20)` → `startDemo()` → set cookie (`as:"fan"`) → 303 to `/`. `DELETE /api/demo` clears the cookie → 303 to `/login`. `POST /api/demo/view` body `{ as: "fan" | "creator" }` re-signs the cookie → 303 to `/` or `/studio`.

- [ ] **Step 1: Write failing tests:**
  - `startDemo clones the template history into a fresh guest fan` (4 attempts, 1 note, 1 message, member).
  - `two demos are isolated` (uses `loadState` under each cookie).
  - `a valid demo cookie is reused instead of creating a second sandbox` (Review Focus 5).
  - `the sixth demo start from one IP within an hour is refused`.
  - `cleanup removes expired sandboxes and their photos but keeps live ones` (Blobs mocked as in Task 7).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (transaction via `db.transaction`, or `db.$client`/pool per Task 1's decision). **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: 방문자별 데모 샌드박스`.

### Task 9: Screen integration (minimal UI edits)

**Files:**
- Modify: `src/app/layout.tsx` (remove `PreviewStateProvider`), `src/app/(fan)/layout.tsx`, `src/app/(lounge)/layout.tsx`, `src/app/(studio)/layout.tsx` (add provider + server gate), `src/lib/preview-state.tsx`, `src/components/auth/SocialLogin.tsx`, `src/app/login/page.tsx`, `src/components/shell/AppShell.tsx`, `src/components/shell/StudioShell.tsx`, `src/components/circle/VoteCard.tsx`, `src/components/circle/CircleView.tsx`, `src/components/studio/StudioOverview.tsx`, `src/components/lounge/LoungeView.tsx`
- Create: `src/components/auth/IdentityCallback.tsx`, `src/lib/session-retry.ts`, `tests/session-retry.test.ts`
- Port: `tests/fan-views.test.tsx`, `tests/studio-inbox.test.tsx`

**Interfaces:**
- Consumes: `getViewer` (Task 4), `/api/demo` routes (Task 8), `PreviewState.poll` (Task 5).
- Produces: `withSessionRetry<T>(run: () => Promise<T>, refresh: () => Promise<unknown>): Promise<T>` — on an error whose message is `"Not signed in"`, calls `refresh()` once (`refreshSession` from `@netlify/identity`) and retries once; on a second failure sets `window.location.href = "/login"`.
- Behavior to wire (spec §2 goal 6, §7-1):
  - Group layouts: `const viewer = await getViewer(); if (!viewer) redirect("/login")`; `(studio)` also redirects non-creators to `/`.
  - `/login`: Google button → `oauthLogin("google")`; replace "Browse without signing in" with a "Try the demo" form posting to `/api/demo`; landing page `/` mounts `IdentityCallback` (calls `handleAuthCallback()` then `window.location.href = "/"` when a result is returned).
  - `AppShell` "Soo's studio (demo)" and `StudioShell` "← Fan app (demo)" become forms posting to `/api/demo/view`; show a slim banner "You're exploring a demo · Exit demo" (exit = `DELETE /api/demo` via fetch then reload) only when the viewer is a guest. Studio link hidden for real fans.
  - `preview-state`: `join`/`leave` navigate to `redirect` when non-null, else `refresh()`; focus refresh at most once per 60 s; reads/writes wrapped in `withSessionRetry`.
  - `LoungeView`: pause the 20 s interval while `document.visibilityState === "hidden"`; resume with an immediate refresh.
  - `VoteCard`, `CircleView`, `StudioOverview`: read options from `state.poll` instead of `@/lib/mock/circle`.

- [ ] **Step 1: Write failing test** `tests/session-retry.test.ts`: `withSessionRetry refreshes once then retries` (Review Focus 2) and `gives up to /login after the second failure`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement helper and all wiring above. **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npm run lint` → clean.
- [ ] **Step 5:** Manual check with `netlify dev`: `/` redirects to `/login`; "Try the demo" lands on Today with Olivia's cloned history; studio switch works; a second browser profile's demo cannot see the first's new photo.
- [ ] **Step 6:** Commit `feat: 화면을 로그인·데모 세션에 연결`.

### Task 10: Remove leftovers and update local docs

**Files:**
- Delete: data moved into the seed from `src/lib/mock/{community,wall,studio,circle,challenges}.ts` (keep `map.ts`; in `studio.ts` keep only `overviewSample`; in `chat.ts` keep only `lounge`, `channels`, `sampleMembers`), `scripts/smoke-local.mjs`, `.data` handling in `.gitignore` comments
- Modify: `README.md` (run: `npm i -g netlify-cli`, `netlify link`, `netlify database migrations apply`, `netlify dev`; env vars list), `HANDOFF.md` (point to the spec), `.env.example` (`DEMO_SESSION_SECRET`, `UPLOADS_STORE`, `SHOW_PERSONAS`, `DEV_FAKE_IDENTITY`, `HEALTH_TOKEN`, `STRIPE_*`, `SENTRY_DSN`)

- [ ] **Step 1:** Delete/trim; fix imports until `npx tsc --noEmit`, `npm run lint`, `npx vitest run` are clean.
- [ ] **Step 2:** `npm run build` succeeds locally.
- [ ] **Step 3:** Commit `chore: SQLite·mock 잔여물 정리와 실행 안내 갱신`.

### Task 11: Netlify project wiring and first production deploy

**Files:**
- Create: `netlify.toml`, `netlify/functions/cleanup.mts`

**Interfaces:**
- `netlify.toml`: `[build.environment] NODE_VERSION = "24"`; rate-limit rules (spec §9) for `/api/demo` (10 per 60 s, `aggregate_by = ["ip", "domain"]`) and `/api/uploads` (20 per 60 s) using the `[[redirects]]` + `[redirects.rate_limit]` syntax from the `netlify-config` skill.
- `cleanup.mts`: `export const config = { schedule: "0 18 * * *" }`; calls `cleanupExpiredSandboxes(50)`.
- Env vars (`netlify env:set`, per context): `DEMO_SESSION_SECRET` (random 32 bytes, all contexts), `UPLOADS_STORE` = `uploads` (production) / `uploads-preview` (deploy-preview, branch-deploy, dev), `HEALTH_TOKEN` (random).

- [ ] **Step 1:** Commit the two files; open PR `infra/netlify` → `main`.
- [ ] **Step 2 (user, interactive):** connect the repo: user runs `! netlify init` (or Netlify UI → Link repository) and approves the GitHub app for `kako-labs/with-soo`. Enable Identity + Google provider (default credentials) + open registration in the Netlify UI. Do not give anyone the `creator` role on production (spec §6-1 rule 3); test creator flows on deploy previews only.
- [ ] **Step 3:** On the PR's deploy preview verify: build passes (watch for `partialPrefetching` errors → if present, remove that flag and note it in the PR), migrations applied (`netlify database status`), Google login round-trip, demo flow, rate-limit rule visible in deploy log (if rules are rejected for adapter paths, note it — app-level limits still apply).
- [ ] **Step 4 (user approval):** merge PR → first production deploy (15 credits) → set project visibility to Public in the Netlify UI.
- [ ] **Step 5:** Record results in the PR description.

## Day 3 (12/2): payments, CI/CD, health

### Task 12: Stripe test-mode subscriptions

**Files:**
- Create: `src/server/payments/provider.ts`, `src/server/payments/stripe.ts`, `src/app/api/webhooks/stripe/route.ts`, `tests/payments.test.ts`
- Modify: `src/server/actions.ts` (`joinCircle`, `leaveCircle`), `src/server/membership.ts`, `package.json` (`npm i stripe`)

**Interfaces:**
- `interface PaymentProvider { createCheckout(user: Viewer, planId: string): Promise<string>; createPortal(userId: string): Promise<string>; parseWebhook(rawBody: string, signature: string | null): Promise<PaymentEvent | null> }`
- `type PaymentEvent = { id: string; type: string; userId: string | null; customerId: string | null; subscriptionId: string | null; status: string | null; currentPeriodEnd: Date | null; cancelAtPeriodEnd: boolean }`
- `applyPaymentEvent(e: PaymentEvent): Promise<"applied" | "duplicate">` in `membership.ts` — inserts `payment_events` first (conflict → `"duplicate"`), then upserts `subscriptions` by `provider_subscription_id`; never downgrades on an event older than the stored `updated_at`.
- `joinCircle()`: member → `{ redirect: null }`; otherwise `{ redirect: await provider.createCheckout(viewer, "circle-monthly") }` (Checkout `client_reference_id = viewer.id`, success/cancel URLs from `URL` env → `/circle`). `leaveCircle()`: `demo` subscription → cancel in DB, `{ redirect: null }`; `stripe` → `{ redirect: portalUrl }`.
- Env: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_CIRCLE` (functions scope).
- Webhook route: `await req.text()` → `parseWebhook` → 400 on bad signature → `applyPaymentEvent` → 200.

- [ ] **Step 1: Write failing tests** (sign payloads with `stripe.webhooks.generateTestHeaderString`, no network; mock Checkout/Portal creation):
  - `checkout.session.completed makes the fan a member`.
  - `a duplicated event is applied once`.
  - `subscription.updated arriving before checkout.completed still ends active` (Review Focus 3).
  - `subscription.deleted ends membership`.
  - `a bad signature is rejected with 400`.
  - `a guest leaving a demo subscription and joining again gets a Checkout URL`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5 (user):** create Stripe test account, product "Circle" $3.99/month, set env vars, add webhook endpoint `https://with-soo.netlify.app/api/webhooks/stripe` (events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`).
- [ ] **Step 6:** After merge, verify on production with card `4242 4242 4242 4242`: join → webhook 200 → lounge opens. Commit `feat: Stripe 테스트 결제로 Circle 구독`.

### Task 13: CI/CD pipeline

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy-smoke.yml`, `.github/dependabot.yml`, `scripts/smoke.mjs`

**Interfaces:**
- `ci.yml` on `pull_request` and `push` to `main`: Node 24, `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.
- `deploy-smoke.yml` on `deployment_status` (state `success`): `node scripts/smoke.mjs "$TARGET_URL"`.
- `scripts/smoke.mjs <baseUrl>`: `GET /api/health` 200 → `POST /api/demo` (keep cookie) → `GET /` 200 → `GET /together` 200 → `DELETE /api/demo`; exits non-zero on any failure. (Does not hit `?deep=1`, so it only wakes the preview DB through the demo start.)
- `dependabot.yml`: npm weekly, GitHub Actions weekly.

- [ ] **Step 1:** Add files; run `node scripts/smoke.mjs http://localhost:8888` against `netlify dev` → passes.
- [ ] **Step 2:** Push; confirm both workflows run on the PR.
- [ ] **Step 3 (needs org admin):** protect `main`: required check `ci`, require PR. `gh api -X PUT repos/kako-labs/with-soo/branches/main/protection ...` or GitHub UI; if the user lacks admin, ask 송호현.
- [ ] **Step 4:** Commit `chore: CI와 배포 후 스모크 테스트`.

### Task 14: Health endpoint and error monitoring

**Files:**
- Create: `src/app/api/health/route.ts`, `tests/health.test.ts`, Sentry files per `@sentry/nextjs` manual setup (`instrumentation.ts`, `instrumentation-client.ts`, `sentry.server.config.ts`)
- Modify: `next.config.ts` (`withSentryConfig`), `package.json`

**Interfaces:**
- `GET /api/health` → `{ ok: true, version: process.env.COMMIT_REF ?? "dev", time: ISOString }`, no DB/Blobs access.
- `GET /api/health?deep=1` with `x-health-token: $HEALTH_TOKEN` → also `select 1` and a Blobs `list({ prefix: "health/", paginate: false })`; returns 503 with `{ ok:false, failed: [...] }` on failure; 401 without the token.

- [ ] **Step 1: Write failing tests:** `shallow health never touches the database` (mock `getDb` to throw → still 200), `deep health requires the token`, `deep health reports a failed database as 503`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Sentry: `npm i @sentry/nextjs`, DSN via `SENTRY_DSN`/`NEXT_PUBLIC_SENTRY_DSN`, `tracesSampleRate: 0.1`, disabled when DSN missing. **Decision rule:** if `npm run build` fails with Next 16, drop Sentry for this round and note in OPERATIONS.md that errors are watched via Netlify function logs.
- [ ] **Step 6:** Commit `feat: 헬스체크와 Sentry 오류 감시`.

## Day 4 (12/3): resilience and documentation

### Task 15: Rate limits, load test, uptime

**Files:**
- Modify: `src/server/actions.ts` (writes), `src/app/api/uploads/route.ts`, `src/server/payments/stripe.ts` call site
- Create: `scripts/load/k6-demo.js`, `tests/rate-limit.test.ts`

**Interfaces:**
- App-level limits via `hit()` (Task 8): writes (`addAttempt`, `sendMessage`, `sendReply`, `saveStudioChallenge`, `toggleLike`, `toggleMessageHeart`) 30 per 60 s per user → throw `Error("Too many requests")`; uploads 20 per 600 s per user → 429; checkout 5 per 600 s per user.
- `k6-demo.js`: 50 VUs × 2 min against a deploy preview: `POST /api/demo` once per VU, then loop `GET /`, `GET /together`, `GET /assets/fans/<random>.jpg`; thresholds `http_req_failed < 1%`, `p(95) < 1500 ms`.

- [ ] **Step 1: Write failing test** `tests/rate-limit.test.ts`: `the 31st write in a minute is refused, the next window is allowed`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Commit `feat: 앱 수준 요청 제한`.
- [ ] **Step 5:** Run `k6 run -e BASE_URL=<preview url> scripts/load/k6-demo.js` once (`brew install k6` if missing); save the summary for Task 16. Check DB awake hours afterwards (Netlify DB dashboard) and report to the user if above 24 h (also checked daily during the hackathon).
- [ ] **Step 6 (user):** create a free uptime monitor on `https://with-soo.netlify.app/api/health` every 5 min with email alerts.

### Task 16: Architecture and operations documents

**Files:**
- Create: `docs/ARCHITECTURE.md`, `docs/OPERATIONS.md`
- Modify: `README.md` (links), `HANDOFF.md` (what changed for 송호현: `actions.ts` contract, `joinCircle` return, PR flow, `netlify dev`)

**Content (decided):**
- `ARCHITECTURE.md` (English, for judges): system diagram (Mermaid: browser → Netlify CDN → Next.js functions → Netlify DB / Blobs / Identity / Stripe), data model ERD from the spec, demo sandbox isolation explanation, security notes (private photos, signed demo cookie, webhook-only membership).
- `OPERATIONS.md` (English): one section per DevOps bonus item (Scaling, CI/CD, Monitoring, Resilience, Maintenance) stating exactly what is configured, where to look (Netlify dashboards, GitHub Actions, Sentry, uptime monitor), the k6 results, rollback procedure (Netlify "Publish deploy" on a previous deploy; migrations are additive), limits (Free DB 48 awake hours/month, credits, upload 4 MB), backups (Netlify DB on-schedule backups kept 3 days on Free plus a backup of the last published deploy; restore overwrites data, so it is a last resort), and on-call (two members, contact via team chat).

- [ ] **Step 1:** Write both documents; every claim must match a real setting or file.
- [ ] **Step 2:** Commit `docs: 아키텍처와 운영 문서`; merge via PR (production deploy).

---

## Self-review notes

- Spec coverage: §6 → Tasks 2–3, 5–6; §7-1 → 4, 8, 9; §7-2 → 7; §7-3 → 12; §7-4 → 1, 5; §7-5 → 8, 11; §8 → 10; §9 → 11, 13–16; §11 user items → Task 11 Step 2/4, Task 12 Step 5, Task 13 Step 3, Task 15 Step 6; DB-hours watch → Task 15 Step 5 and daily check (memory).
- Dependencies: 1 → 2 → 3 → (4, 5) → 6 → 7 → 8 → 9 → 10 → 11 → (12, 13, 14) → 15 → 16.
