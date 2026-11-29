# SQLite local handoff design

## Intent and authority

The user asked to convert the app to SQLite and finish the app/UI work required before the teammate connects production infrastructure. This follows the reviewed main commit `1489d2c5cb76719f47852f4fdfb2347ade4a2ca0`, the supplied teammate screenshot requesting local images and SQLite, and HANDOFF.md's local-development/infrastructure split. The user delegated implementation choices and requested continuous execution.

## Decisions

- Use a single local SQLite database by default, with Drizzle and a SQLite driver compatible with the installed Drizzle version. Keep image files in the existing local uploads folder.
- Preserve existing PGlite data. Provide an explicit import command that reads a copy of the source and refuses to overwrite a populated SQLite destination. Normal app startup must never delete or silently migrate data.
- Keep the existing screen design, Inbox swipe interaction, and accepted reduced feature scope. Preserve Next.js/React versions.
- A shared catalog combines the three starter challenges with DB-created challenges. Fans see published challenges and scheduled challenges whose start date has arrived. Date-only scheduling uses Asia/Seoul and the editor explains that timezone.
- New challenges must support discovery, detail, photo submission, retries, creator Inbox filters, and per-challenge counts. Draft/future/unknown challenges cannot receive new submissions. Existing participation history remains readable if a challenge is later unavailable.
- The participation map uses all persisted submissions and their real dates, offers month navigation, preserves record links, and maps retries/replies to their own submission. Do not insert fictional dates into real history.
- Together includes real public submissions from all users, with persisted likes and working post detail. Private submissions remain visible only in their owner's personal views and in the creator queue when explicitly sent to Soo.
- Lounge hearts persist; failed sends keep the whole draft; polling must not pull a reader away from old messages. Existing sample content may remain clearly identified as demonstration content.
- Data-loading failures are distinct from genuine empty states. Mutations show success only after persistence. Refresh on navigation/focus and explicit retry must discover newly submitted work without a full browser reload.
- Creator counts for members/photos/votes/challenges use persisted data. Revenue and unavailable historical membership data must not be invented; billing remains an integration point.
- Real identity, payments, production hosting and object storage remain the teammate's infrastructure work. Keep demo mode clearly documented and fail closed when demo mode is disabled without an auth implementation.

## Approaches considered

1. Retain PGlite: least code change, but does not satisfy the explicit SQLite request.
2. SQLite locally plus PostgreSQL in production: possible but adds a second schema/migration/test path before production architecture is settled.
3. SQLite local handoff, with stable server-action interfaces and documented future infrastructure seams: chosen by the implementer under the user's delegation. It satisfies the current request without maintaining two live database implementations.

## Architecture

Keep the existing Next.js server actions as the UI's entry points. Centralize challenge eligibility and public-post serialization in server helpers, with shared serializable types and small pure UI helpers. Use SQLite integration tests for persistence and relationships, and focused component/helper tests for real-date mapping and failure states. Use a temporary isolated DB/upload directory for runtime checks.

## Acceptance

1. A clean checkout starts with a real SQLite file and no PostgreSQL server.
2. Date, boolean, JSON, votes, replies, relationships and images survive closing and reopening the app/database.
3. A published custom challenge can be joined, appears in creator filters and counts, and receives a reply that the submitting fan can see.
4. Draft/future challenges are hidden and rejected by the server; Korean start-date boundaries are deterministic.
5. More than three records across month/year boundaries remain accessible at their actual dates; clicking an own post reaches that record.
6. Another fan can see and like a public post but cannot read a private one. YouTube consent is independent of visibility.
7. New requests appear after Inbox refresh; a failed fetch never says all work is done. Failed saves never show success.
8. Build, lint, meaningful automated tests and desktop/mobile runtime checks pass, with limitations recorded honestly.

## Non-goals

No redesign, payment provider account, production deployment, externally sent messages, or reintroduction of features removed in the latest team decisions. No destructive reset of existing user data.
