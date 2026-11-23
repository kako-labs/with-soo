# 인프라 넘김 메모 (2026-11-23, 송호현 → 전경연)

11/23 회의 결정 3: 송호현이 **로컬 DB 기반**으로 개발 → 전경연이 **설정을 바꿔 연결**.
지금 앱은 로컬 DB로 끝까지 동작한다. 아래 표의 "바꿀 곳"만 손대면 실제 서비스에 붙는다.

## 지금 상태

| 부분 | 지금 (로컬) | 연결할 때 | 바꿀 곳 |
|---|---|---|---|
| DB | PGlite — 파일 속 진짜 Postgres (`.data/pglite`). 설치 필요 없음 | Postgres 서버 (Render 등) | `DATABASE_URL` 만 넣기. 표는 앱 시작 시 `drizzle/` SQL로 자동 생성 |
| 사진 | `.data/uploads` 폴더, `/api/uploads/<이름>` 으로 보여 줌 | R2 등 (Render는 여러 대일 때 디스크 공유 안 됨) | `src/server/storage.ts` 의 `saveImage` / `readImage` |
| 로그인 | 데모: 팬 Olivia, Creator preview는 Soo | Better Auth + Google | `src/server/auth.ts` 의 `currentUser` / `requireCreator`, `DEMO_MODE=false` |
| 구독 결제 | `joinCircle()` 이 바로 켬 (결제 없음) | Stripe 등 | `src/server/actions.ts` 의 `joinCircle` → 결제 페이지, `users.circle` 은 웹훅에서 |
| 배포 | `npm run build && npm start` | | 빌드·시작 명령 그대로 |

## 구조

- `src/server/db/schema.ts` — 표 5개: `users`, `attempts`(참여 사진), `reactions`(SOO 반응), `likes`, `votes`
- `src/server/db/index.ts` — 연결 + 마이그레이션 적용 + 데모 사용자(olivia, soo) 넣기
- `src/server/actions.ts` — 화면이 부르는 서버 함수. 모두 `auth.ts`로 사용자 확인
  - `loadState` `toggleLike` `castVote` `joinCircle` `addAttempt` `loadCreatorQueue` `sendReply`
  - 반응 요청 한 달 2번, 재도전 연결은 **서버가** 정한다
- `src/app/api/uploads/` — 사진 올리기(POST)·보기(GET)
- `src/lib/preview-state.tsx` — 화면 쪽 상태. 처음에 `loadState`, 바꿀 때 서버 함수 호출
- 도전·가상 팬 사진·지도 예시는 아직 `src/lib/mock/` 코드 (콘텐츠라 DB에 안 넣음)

## 표를 바꿀 때

```bash
# src/server/db/schema.ts 수정 후
npm run db:generate   # drizzle/ 에 새 SQL 생성 → 커밋
```
앱이 시작할 때 아직 안 한 SQL만 적용한다. 지우는 변경은 피하고 추가만.

## 확인한 것 / 안 한 것

- 확인: 빌드·린트 통과. 빈 로컬 DB에서 브라우저 흐름 18개 통과(사진 올리기·서버 저장·사진 보기·월 2회 반응·Studio 반응 → 팬 알림 등). 서버를 껐다 켜도 기록 유지.
- 안 함: **`DATABASE_URL`로 실제 Postgres 서버에 붙이는 것은 아직 안 돌려 봤다** (Docker가 꺼져 있었음). 같은 SQL·같은 Drizzle이라 붙을 것으로 보지만 처음 연결 때 확인 필요.
- 아직 없음: 다른 팬이 "앱에 공개"한 사진을 함께 탭에 보여 주기(지금은 내 것 + 가상 팬). 로그인이 붙어 사용자가 여러 명이 되면 필요.
