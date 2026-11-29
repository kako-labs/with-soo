# SQLite and local app handoff implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the SQLite-backed local app with a complete creator-to-fan participation/reply flow and accurate UI state.

**Architecture:** Preserve Next.js server-action boundaries and existing screens. Replace the PostgreSQL data layer with SQLite, add a shared challenge catalog and public feed, then connect UI consumers and validate persistence.

**Tech Stack:** Existing Next.js 16.4.6, React 19.3.0, TypeScript, Drizzle 0.45.x, SQLite; focused automated tests using a compatible lightweight runner.

**Spec:** docs/superpowers/specs/2026-11-29-local-handoff-design.md

## Global Constraints

- Preserve the existing screen design and Next.js/React versions.
- SQLite is the default local database. Images stay in the local uploads directory.
- Never delete existing PGlite data or silently replace an existing SQLite database.
- Date-only challenge scheduling uses Asia/Seoul.
- Real identity, payments, hosting and object storage remain integration points.
- Do not send messages, deploy publicly, or merge the shared main branch as part of this task.
- Read relevant installed Next.js documentation before writing code, as AGENTS.md requires.

## Review Focus

- A draft/future challenge opened through a stale URL must still reject a submission.
- Private posts and nonmember reply requests must not leak through community APIs.
- More than three records, same-day retries, month-end/day 31 and December/January must remain accessible.
- Failed reads/saves and out-of-order refreshes must retain accurate UI/data state.
- Reopening the database and legacy import must preserve IDs, dates, arrays, booleans, relations and upload URLs.

## Task 1: SQLite persistence and safe legacy import

**Files:** src/server/db/index.ts, src/server/db/schema.ts, new src/server/db/sqlite.ts and seed helper if useful; drizzle.config.ts; SQLite migrations under drizzle/sqlite; package.json and lock; next.config.ts; .env.example; scripts/import-pglite.ts; tests/db.test.ts; test runner config.

**Interfaces:** Preserve `getDb(): Promise<Db>` and `schema` exports for server actions. Provide `openDatabase(filename: string, options?: { seedDemo?: boolean }): Db` or an equivalent documented factory for the CLI/tests. Keep Date/boolean/JSON application types. Add `messageHearts` with `{userId, messageId, createdAt}` and a composite primary key; messageId may reference known sample messages, so no FK to messages. Existing users/attempts/reactions/likes/votes/messages/studioChallenges keep their logical columns.

- [x] Add behavioral tests proving SQLite file persistence/reopen, data-type round trips, foreign keys, idempotent one-time demo seeding and upsert behavior. Observe the new SQLite expectation fail on baseline.
- [x] Install a compatible SQLite driver and test runner; keep Next/React fixed. Convert schema/connection/migrations and support `SQLITE_PATH`, default `.data/with-soo.sqlite`.
- [x] Add a legacy import command that uses a copy of a PGlite directory, preserves all seven legacy tables, imports in FK-safe order inside a transaction, and refuses a populated target. Source and uploads must remain intact. PGlite may remain a development dependency solely for this command.
- [x] Test the importer against a real small PGlite fixture and reopen the SQLite result; test populated-target refusal.
- [x] Run focused tests, type check/build as available, self-review and commit only assigned files. Report exact commands and results.

## Task 2: Shared catalog and real local data flow

**Files:** src/lib/types.ts; src/server/actions.ts; new src/lib/challenge-catalog.ts and src/server/catalog.ts as appropriate; tests/actions.test.ts; tests/challenges.test.ts.

**Interfaces:** Extend PreviewState with `challenges: Challenge[]` and `community: CommunityPost[]`; CommunityPost gains optional `userId`, `createdAt`, `sample`. ChatMessage gains `hearted?: boolean`. Add `toggleMessageHeart(messageId: string): Promise<boolean>`. Extend StudioStats with total photos, per-challenge photos, and daily photo activity; keep votes/members. Preserve existing action names and mutation results.

- [x] Add real-DB tests for custom challenge publish/participate/reply, hidden draft/future challenges, strict calendar validation at Korean midnight, multiple users/public versus private posts, persisted likes/hearts and real counts. Mock only Next's request cookie boundary, not DB behavior.
- [x] Implement shared catalog normalization and eligibility. Enforce eligibility in addAttempt and use the actual challenge title. Keep historical title fallback for deleted/unavailable challenges.
- [x] Return real community posts and counts, validate like targets/privacy, persist Lounge hearts, and preserve ownership/member checks. Unknown demo users may be initialized through the existing explicit demo-mode path; production auth stays closed.
- [x] Run meaningful tests and commit; record the final interface contract for UI work.

## Task 3: Fan UI and actual participation history

**Files:** src/lib/preview-state.tsx; components/today, challenge, compose, together, story, map, circle, lounge; scoped style additions; tests for date/history helpers and state behavior.

**Interfaces:** Consume the extended PreviewState catalog/community and existing Promise<boolean> mutation results. Preserve server-action names. Keep creator UI files out of this task.

- [x] Add tests for four-plus records across months/year/day 31, same-day retries, per-record replies and Today filtering by challenge/date.
- [x] Use the shared catalog throughout discovery/details/compose/filters; unknown IDs must show unavailable feedback rather than silently substituting comfort.
- [x] Use all real submission timestamps in a month-navigable map. Preserve stable submission keys and direct record links. Reuse prior branch work selectively where it fits current styling.
- [x] Render real community posts/details/likes; keep private records out of the public wall. Correct Today ownership/participation checks.
- [x] Add accurate loading/error/retry and mutation pending/success/failure feedback. Restore complete Lounge drafts after failure and preserve reading scroll position on polling. Persist hearts through the server action.
- [x] Run focused tests/type checks and commit only assigned files.

## Task 4: Creator refresh and honest metrics

**Files:** components/studio/useStudioQueue.ts, StudioInbox.tsx, StudioOverview.tsx, StudioChallenges.tsx; scoped studio CSS; focused queue tests.

- [x] Test failed load versus empty queue, manual/focus refresh, and stale-result ordering.
- [x] Replace permanent one-load queue cache with refreshable shared state. Show retry/error and pending refresh while preserving previous data.
- [x] Use real/custom challenge names and filters in Inbox and Overview, and real member/photo/vote counts. Show unavailable billing/history explicitly without inventing values.
- [x] Refresh catalog after challenge changes and explain scheduled-date timezone; preserve existing swipe/editor interactions.
- [x] Run tests, lint and build, then commit.

## Task 5: End-to-end verification and handoff

**Files:** README.md, HANDOFF.md, focused test scripts/CI as needed; docs verification record.

- [x] Run complete test suite, lint and production build.
- [x] Run app with isolated temporary SQLite/upload paths; verify custom challenge/photo/Inbox/reply flow, second-user public/private behavior, failed fetch behavior, and persistence across restart.
- [ ] Inspect desktop/mobile layouts using the existing browser tool. Check map month/day 31, dialog/compose, Inbox and custom challenge rendering.
- [x] Review the complete diff independently; fix material findings and reverify the affected flows.
- [x] Update SQLite setup/import/backup commands and explicit infrastructure handoff boundaries. Record actual evidence and any limits.
- [ ] Publish the tested change set to codex/sqlite-local-handoff and create a reviewable PR when supported; report the concrete result without claiming unrun checks.
