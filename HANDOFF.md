# 인프라 넘김 메모 (2026-11-23 작성, 11/25 갱신, 송호현 → 전경연)

11/23 회의 결정 3: 송호현이 **로컬 DB 기반**으로 개발 → 전경연이 **설정을 바꿔 연결**.
지금 앱은 로컬 DB로 끝까지 동작한다. 아래 표의 "바꿀 곳"만 손대면 실제 서비스에 붙는다.

## 지금 상태

| 부분 | 지금 (로컬) | 연결할 때 | 바꿀 곳 |
|---|---|---|---|
| DB | PGlite — 파일 속 진짜 Postgres (`.data/pglite`). 설치 필요 없음 | Postgres 서버 (Render 등) | `DATABASE_URL` 만 넣기. 표는 앱 시작 시 `drizzle/` SQL로 자동 생성 |
| 사진 | `.data/uploads` 폴더, `/api/uploads/<이름>` 으로 보여 줌 | R2 등 (Render는 여러 대일 때 디스크 공유 안 됨) | `src/server/storage.ts` 의 `saveImage` / `readImage` |
| 로그인 | 데모: 팬 Olivia, Creator preview는 Soo | Better Auth + Google | `src/server/auth.ts` 의 `currentUser` / `requireCreator`, `DEMO_MODE=false` |
| 구독 결제 | `joinCircle()` 이 바로 켬 (결제 없음) | Stripe 등 | `src/server/actions.ts` 의 `joinCircle` → 결제 페이지, `users.circle` 은 웹훅에서 |
| 라운지 새 메시지 | 20초마다 다시 불러옴 (`LoungeView`) | 실시간(웹소켓·SSE 등)이 필요하면 | `src/components/lounge/LoungeView.tsx` 의 `refresh` 주기 |
| 배포 | `npm run build && npm start` | | 빌드·시작 명령 그대로 |

## 화면 (11/25)

- 팬 앱 `(fan)`: Today · 함께(사진 벽) · 내 기록(스탬프·참여 지도) · Circle(회원 카드)
- SOO 관리자 화면 `(studio)` (11/27 재설계 — 사용자: “이렇게 다 나열하면 오히려 보기 불편할 거 같아”):
  - `/studio` **Overview** (11/27 2차, 사용자: “더 딱 한 눈에 들어오게”) — 숫자 3개(매출·회원·주간 사진)를 누르면 바뀌는 큰 그래프 하나 + 답장 기다리는 수 카드(도전별 나눔) + 도전별 표 + 다음 도전 투표. 사진 줄은 Inbox와 겹쳐서 뺐다. 회원·매출·사진 합계는 예시 숫자(`src/lib/mock/studio.ts`의 `overviewSample`) → 결제·DB 집계로 바꿀 자리. 투표·회원 수는 DB 값을 더한다(`loadStudioStats`)
  - `/studio/inbox` **Inbox** (11/27 4차, 사용자: “카드로 돼서 드래그할 수 있는 거 … 그 느낌으로” → 「겹친 카드 더미(스와이프)」 선택) — 「To answer / Sent」 탭 + 도전 거르기 + 가운데 큰 카드 한 장(뒤에 다음 카드가 겹쳐 보임). 카드를 어느 방향으로든 끌어 던지거나(11/27 사용자: “모든 방향 다 되게”) →/← 로 넘기고, 옆(휴대폰은 아래)에서 바로 note(빠른 문구 버튼은 사용자 결정으로 뺌). 보내면 카드가 날아가고 다음 장. 다시 해 본 팬은 카드 안 「First try / Now」. SOO 화면 전체 흰 바탕·연보라
  - Overview 도전 표의 「Came back」(다시 해 본 비율) 칸은 사용자 결정으로 뺐다(11/27)
  - `/studio/challenges` **Challenges** (11/27, 사용자: “챌린지를 등록하는 화면도 있어야 할 거 같아”) — 목록(Live·Scheduled·Draft, 처음 도전 3개는 고치지 않음) + 편집기(사진·제목·짧은 이름·분야(추천 9개 + 직접 적기)·SOO 이야기·준비물(쇼핑 링크 선택)·순서·지금 공개/날짜 예약/임시 저장·삭제. 「참여 방법 두 가지」·「걸리는 시간」 칸은 사용자 결정으로 뺌, DB 열은 빈 값). 오른쪽에 팬 앱 Today 카드 모양 미리보기. DB 표 `studio_challenges`(`drizzle/0002`). **아직 안 함: 새로 만든 도전을 팬 앱 Today·Inbox 거르기·Overview 표에 띄우기**(팬 앱은 아직 `src/lib/mock/challenges.ts`를 읽음)
  - 예시 팬 요청 약 30건(`studioSampleRecords`, 사진 벽 사진으로 만듦)이 실제 DB 요청과 섞여 보인다. 일부는 이미 보낸 note(예시)가 있다
- **Circle 라운지 `(lounge)`: `/lounge` — 구독자(Circle)만 쓰는 대화방 하나.** 서버(`requireMember`)도 회원이 아니면 읽기·쓰기를 막는다

## 구조

- `src/server/db/schema.ts` — 표 7개: `users`, `attempts`(참여 사진), `reactions`(SOO note), `likes`, `votes`, `messages`(라운지 대화, 11/25), `studio_challenges`(SOO가 만든 도전, 11/27)
- `src/server/db/index.ts` — 연결 + 마이그레이션 적용 + 데모 사용자(olivia, soo) + **빈 DB면 Olivia의 시연용 기록**(사진 4장·SOO note 1개·라운지 메시지 1개)
- `src/server/actions.ts` — 화면이 부르는 서버 함수. 모두 `auth.ts`로 사용자 확인
  - `loadState` `toggleLike` `castVote` `joinCircle` `leaveCircle` `addAttempt` `loadCreatorQueue` `sendReply` `loadChannel` `sendMessage` · 관리자 `loadStudioStats` `loadStudioChallenges` `saveStudioChallenge` `deleteStudioChallenge`
  - SOO에게 보내기: Circle 회원이 체크한 것만, **횟수 제한 없음**(11/24). 재도전 연결은 서버가 정한다
- `src/app/api/uploads/` — 사진 올리기(POST)·보기(GET)
- `src/lib/preview-state.tsx` — 화면 쪽 상태. 처음에 `loadState`, 바꿀 때 서버 함수 호출
- 콘텐츠는 아직 `src/lib/mock/` 코드 (DB에 안 넣음): 도전, 가상 팬 사진(`wall.ts`, 112장), 라운지 예시 대화(`chat.ts`), 지도 예시
- 가상 팬 사진 `public/assets/fans/` 는 Pexels 무료 사진(출처 표기 불필요). 이름·글은 지어낸 예시

## 표를 바꿀 때

```bash
# src/server/db/schema.ts 수정 후
npm run db:generate   # drizzle/ 에 새 SQL 생성 → 커밋
```
앱이 시작할 때 아직 안 한 SQL만 적용한다. 지우는 변경은 피하고 추가만.
데모 기록을 처음 상태로 되돌리려면 서버를 끄고 `.data` 폴더를 지운 뒤 다시 켠다.

## 확인한 것 / 안 한 것

- 확인: 빌드·타입·린트 통과. 빈 로컬 DB에서 브라우저 흐름(사진 올리기·서버 저장·SOO note → 팬 알림·라운지 쓰기 후 새로고침 유지 등). 서버를 껐다 켜도 기록 유지.
- 안 함: **`DATABASE_URL`로 실제 Postgres 서버에 붙이는 것은 아직 안 돌려 봤다.** 같은 SQL·같은 Drizzle이라 붙을 것으로 보지만 처음 연결 때 확인 필요.
- 아직 없음: 다른 실제 사용자가 "앱에 공개"한 사진을 함께 탭에 보여 주기(지금은 내 것 + 가상 팬). 로그인이 붙어 사용자가 여러 명이 되면 필요. 라운지 하트는 화면에만 표시(저장 안 함).
