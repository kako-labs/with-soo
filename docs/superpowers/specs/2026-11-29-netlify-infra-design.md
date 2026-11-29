# with soo — Netlify 실서비스 환경 설계

작성: 2026-11-29 · 담당: 전경연(인프라) · 대상 코드: `main` @ `2e4da1c` (송호현 `codex/sqlite-local-handoff` 병합본)

## 1. 왜 하는가

- 해커톤(Extriver Hack the Audience 2026, 마감 **12/5**)을 **Netlify**로 배포한다. 주최 측이 Netlify를 공식 지원한다(팀당 3,000 크레딧 쿠폰, 적용 완료 · 잔액 3,300). Render 혜택 메일은 오지 않았다.
- 송호현이 만든 로컬 DB(SQLite)·로컬 사진 폴더·데모 로그인은 **임시**다. 11/23 회의 결정대로 전경연이 실제 환경에 맞게 **갈아엎는다**. 화면과 기능은 살린다.
- **"실제 서비스라고 가정하고" 꾸린다.** 공고의 DevOps 가산점(최대 +10: 확장·CI/CD·모니터링·복원력·유지보수)과 사업화 심사(기본 보안·콘텐츠 적법 사용·안정성)가 바로 이 부분을 본다.

## 2. 목표 · 하지 않을 것 · 실패 조건

**목표**
1. Netlify 위에서 **실제 사용자**가 Google로 가입해 쓰고, 동시에 **누구나 「데모로 둘러보기」**로 바로 체험할 수 있다(사용자 결정: 안 C).
2. 데모는 **방문자마다 임시 계정**(24시간 뒤 자동 삭제). 데모 방문자끼리, 그리고 실제 사용자와 서로 영향을 주지 않는다(사용자 결정).
3. 가상 팬·예시 사진·SOO 예시 note·기본 도전 3개 같은 **예시 콘텐츠를 전부 DB의 실제 행**으로 넣는다. 코드 속 mock id와 실제 id가 섞이는 구조를 없애고 외래키를 건다.
4. Circle 구독은 **Stripe 테스트 모드** 결제 → 웹훅으로만 회원이 된다(사용자 결정). 수상 후 Extriver PG로 바꿔 끼울 수 있게 결제사를 한 겹 감싼다.
5. DevOps 가산점 항목을 **실제로 갖추고 문서로 남긴다**(9장).
6. 화면이 부르는 서버 함수(`src/server/actions.ts`의 export)의 **이름·입력·출력 모양을 최대한 유지**해 송호현의 화면 작업과 충돌하지 않는다. 화면 파일은 **연결에 꼭 필요한 곳만 전경연이 직접 고치고**(디자인·문구는 건드리지 않음), PR로 송호현이 확인한다. 고칠 곳(빌더 검토로 확인):
   - `src/lib/preview-state.tsx`: 가입 시 즉시 `circle:true` 대신 결제창으로 이동, 창 포커스 때 다시 읽기는 최소 간격(60초) 두기.
   - `src/app/layout.tsx`: `PreviewStateProvider`가 `/login`에서는 `loadState`를 부르지 않게(로그인 전 실패 방지).
   - `src/components/auth/SocialLogin.tsx`: 「Browse without signing in → /」 링크를 「Try the demo」(`POST /api/demo`)로 바꾸고 Google 버튼을 Identity에 연결.
   - `src/components/shell/AppShell.tsx`: 「Soo's studio (demo)」 링크가 데모 쿠키의 `fan|creator`를 바꾸게, 데모 중임을 알리는 배너와 「Exit demo」.
   - `VoteCard`·`CircleView`·`StudioOverview`: 투표 선택지를 mock 대신 `loadState`가 주는 "지금 열린 투표"에서 읽기(`PreviewState`에 투표 선택지 추가).
   - `LoungeView.tsx`: 탭이 숨겨지면 20초 주기 갱신을 멈춤(DB 사용 한도, 12장).

**하지 않을 것 (이번 범위 밖)**
- 라운지 실시간 전송(지금처럼 20초 주기 갱신 유지), 영상 업로드, 이메일 알림, 다국어, 네이티브 앱.
- Extriver PG 실제 연결(인터페이스만), 다중 리전, Netlify 유료 플랜 기능, 미들웨어(인증 확인은 서버 함수·레이아웃에서).

**실패 조건 (동작해도 이러면 실패)**
- 데모 방문자의 행동이 **실제 사용자에게 보이거나 닿는** 경우(예: 데모 SOO가 실제 팬 사진에 note, 데모 글이 공개 피드에 노출).
- **비공개 사진**이 주소만 알면 남에게 보이는 경우.
- 심사 기간에 **크레딧 소진이나 DB 사용 한도 초과로 사이트가 멈추는** 경우.
- 예시 숫자가 **실측처럼** 보이는 경우(예시는 항상 예시로 표시).
- 송호현의 화면이 깨지는 경우.

## 3. 제약

| 제약 | 내용 |
|---|---|
| 일정 | 오늘 11/29. 12/4 기능 동결(개발 설계 문서), 12/5 제출. 실작업 4일 |
| 크레딧 | 3,300(월 300 + 쿠폰 3,000, 쿠폰 만료일 확인 필요). 정식 배포 15/회, 미리보기·롤백 0, 실행 10/GB·시간, 전송 20/GB, 요청 2/1만 건. **0이 되면 팀의 모든 사이트 정지** |
| DB 사용 한도 | **Free는 DB 실행 시간 월 48 CU·시간 상한.** 1 CU 고정, 요청이 없으면 5분 뒤 잠들지만 깨어 있던 5분은 과금. 한도 도달 시 동작은 문서에 없음 |
| Netlify Identity | 로컬 동작 여부가 문서끼리 상충 → 실제 로그인은 미리보기 배포에서 시험 |
| Netlify Database + Drizzle | Netlify 지침상 `drizzle-orm@beta`(현재 `1.0.0-beta.22`) 필수. 마이그레이션은 `netlify/database/migrations/`, **적용된 파일은 수정·삭제 금지**, 열 삭제·이름 변경은 확장→이전→축소 |
| 함수 | 요청 본문 실효 4.5MB(바이너리), 동기 60초, 예약 함수 30초, 메모리 1GB |
| 공개 여부 | 이 팀의 새 프로젝트는 기본 Private(팀 로그인 필요). **Stripe 웹훅은 Public이어야 받음**, Public 전환은 정식 배포 1회 성공 후 가능 |
| 동시 작업 | 송호현이 같은 저장소에서 화면 작업 중. `actions.ts` export 계약을 깨지 않는다 |
| 계정 | 전경연의 Google 계정 하나가 막혀 있음(11/23). Stripe·Sentry·업타임 감시 계정은 새로 만들어야 함 |
| 화면 언어 | 영어 (코드 주석 영어, 문서 한국어) |

## 4. Netlify 플랫폼 사실 (2026-11-29 조사)

| 주제 | 확인한 사실 | 출처 |
|---|---|---|
| Next.js 16 | OpenNext 어댑터 v5가 App Router·Server Actions·Route Handlers·Cache Components·Turbopack을 지원. `partialPrefetching`은 문서에 없음 → 첫 미리보기 배포에서 확인. `netlify.toml` 필수 아님 | docs `/build/frameworks/framework-setup-guides/nextjs/overview`, opennextjs-netlify releases |
| Identity (서버) | `import { getUser } from '@netlify/identity'` → `User \| null`. 쿠키 `nf_jwt`(1시간) + `nf_refresh`. 만료 시 `null` → `refreshSession()`. 서버 함수 안 로그인 후엔 `window.location.href`로 전체 새로고침 | `@netlify/identity` README v2.0.1 |
| Identity (역할·Google) | 역할은 `app_metadata.roles`(`user.roles`). 대시보드 또는 함수의 `admin.updateUser`로 부여, 다음 로그인·갱신 때 반영. **자체 Google OAuth 클라이언트 없이** Netlify 기본 앱으로 Google 로그인 가능. Free 사용자 수 무제한. 안정 id `User.id` | docs `/manage/security/secure-access-to-sites/identity/*`, skill `netlify-identity` |
| Blobs | `getStore(name)`, `set/get/getWithMetadata/delete/list({prefix})`. 사이트 전체 스토어는 **미리보기가 운영 데이터를 덮어쓸 수 있음** → 배포 환경별로 스토어 이름 분리 권장. 기본 일관성은 최대 60초 지연, `consistency:'strong'` 가능. TTL 없음 | skill `netlify-blobs`, docs `/build/data-and-storage/netlify-blobs` |
| 예약 함수 | `netlify/functions/<name>.mts` + `export const config = { schedule }`(UTC). 30초 제한, **정식 배포에서만** 자동 실행, 모든 플랜. v2 함수는 DB 자동 연결 | docs `/build/functions/scheduled-functions` |
| 요청 제한 | Free: **코드 규칙 2개**, 경로 기준, IP+도메인 집계, 창 최대 180초. 어댑터가 만든 Next 경로에 `netlify.toml` 규칙이 적용되는지는 문서에 없음. 서버 함수(Server Action) POST는 페이지 경로와 같아 경로로 구분 불가 | docs `/manage/security/secure-access-to-sites/rate-limiting` |
| DB 로컬·테스트 | `netlify dev`가 Next를 띄우고 로컬 Postgres 제공(`NETLIFY_DB_URL`). 로컬 마이그레이션은 `netlify database migrations apply`. 테스트는 `@netlify/database-dev`의 `NetlifyDB`(메모리, 마이그레이션 적용) | skill `netlify-database/references/local-dev.md` |
| DB 연결 | 풀 설정 불필요(어댑터가 런타임별 커넥터 선택). 클라이언트는 모듈 범위에서 한 번. 트랜잭션은 `db.pool` | skill `netlify-database` |
| 모니터링 | 함수 로그 24시간, Observability(24시간, **알림 없음**), 로그 드레인은 Enterprise. 크레딧 사용량 50/75/(90)/100% 이메일 자동. 내장 업타임 체크 없음 | docs `/manage/monitoring/*`, `/manage/accounts-and-billing/...` |
| 배포 | Git 연동 빌드 + Actions는 검사만 권장. 롤백은 즉시·무료(다음 자동 배포가 덮어씀). DB 스키마는 롤백되지 않음. Free 동시 빌드 1 | skill `netlify-deploy`, docs `/deploy/manage-deploys/*` |
| Stripe 웹훅 | `await req.text()`를 그대로 서명 검증에. 비밀값은 함수 범위 환경 변수(바꾸면 재배포). 미리보기는 별도 DB 브랜치라 운영 웹훅이 반영되지 않음 | docs `/manage/security/secure-access-to-sites/project-visibility` |

## 5. 접근 방식 (검토한 것과 고른 것)

| 결정 | 검토한 안 | 고른 안 · 이유 |
|---|---|---|
| 배포 플랫폼 | Render(원래 설계) / **Netlify** | Netlify. 주최 측 공식 크레딧, Render 혜택은 미수령. Render 트랙·우승 시 +10%는 포기(금액 작음). DevOps 가산점은 플랫폼 무관 |
| DB 작업 방식 | 지금 표를 그대로 Postgres로 옮기기 / **표 다시 설계** | 다시 설계. 예시 콘텐츠를 DB에 넣고(C안) 실제 로그인·결제를 붙이려면 지금 구조(코드 속 mock id, 외래키 없음, 투표 회차 없음, 구독 true/false)로는 안 된다 |
| 데모 계정 | 공용 데모 계정 / Identity에 임시 사용자를 실제로 만들고 지우기 / **앱 자체 임시 세션** | 앱 자체 세션(사용자 결정은 "방문자마다 임시 계정"). Identity 임시 사용자는 만들고 지우는 관리자 호출과 로그인 왕복이 늘고 로컬 시험이 어렵다. 서명 쿠키 + `sandboxes` 표가 단순하고 정리도 DB 연쇄 삭제로 끝난다 |
| 로그인 | Better Auth / **Netlify Identity** | Identity(사용자 결정). Google 연결(자체 OAuth 클라이언트 불필요)·역할 관리를 플랫폼이 맡고 키를 코드에 두지 않음 |
| 결제 | 흉내만 / **Stripe 테스트 모드** | Stripe(사용자 결정). 데모 영상에서 실제 결제 흐름을 보여 사업 모델 심사(30%)에 유리 |
| Drizzle 버전 | 0.45.4 + `pg` 드라이버 / **1.0 베타 + `netlify-db` 어댑터** | 1.0 베타(`1.0.0-beta.22` 고정). Netlify 지침이 필수로 명시하고, 1.0의 마이그레이션 폴더 형식이 Netlify 형식과 같다. 지금 코드는 관계형 쿼리(RQB)를 안 쓰고 `select/insert` 빌더만 써서 1.0 변경의 영향이 작다. **첫날 어댑터가 안 붙으면** 문서화된 대안(`getConnectionString()` + `pg`)으로 바꾼다 |
| 테스트 DB | PGlite 직접 / **`@netlify/database-dev`** | Netlify 것. 운영과 같은 마이그레이션 폴더를 그대로 적용해 차이를 줄인다. 안 되면 PGlite로 대체 |

## 6. 데이터 설계

### 6-1. 핵심 규칙

1. **샌드박스 규칙:** 데모 방문자는 `sandboxes` 행 하나를 받고, 그 안에 임시 팬·임시 SOO 사용자가 생긴다. 사용자는 `users.sandbox_id`로 샌드박스에 묶인다. **어떤 행이든 "작성자의 `sandbox_id`가 비어 있거나 보는 사람의 `sandbox_id`와 같을 때만" 보인다.** 화면에 보이는 개수(좋아요 수·하트 수)도 같은 규칙으로 센다.
   - **운영 숫자(SOO Overview의 회원 수·사진 수·투표 수)는 `kind='real'`만 센다.** persona와 guest는 넣지 않는다(예시가 실측처럼 보이면 실패, HANDOFF의 "실측에 샘플을 더하지 않는다"와 같음). 데모 SOO의 Overview는 코드의 `overviewSample`(sample 표시)에 자기 샌드박스 숫자를 더해 보여 준다.
   - SOO note가 한 사진에 여럿일 수 있다(예시용 SOO·실제 크리에이터·데모 SOO). 화면은 note 하나(`sooPick`)만 받으므로 **보는 사람 샌드박스의 크리에이터 > 실제 크리에이터 > 예시용 SOO** 순서로 하나를 고른다.
2. **삭제는 샌드박스 하나만 지우면 끝:** `sandboxes`를 지우면 `users`가 연쇄 삭제되고, 그 사용자가 만든 모든 행(참여·note·좋아요·투표·메시지·하트·도전·구독)이 외래키 `ON DELETE CASCADE`로 같이 지워진다. 사진 파일은 키 앞부분(`sandbox/<id>/`)으로 찾아 지운다.
3. **예시 콘텐츠 = "persona" 사용자:** 가상 팬들 + 예시용 SOO를 `users.kind='persona'`, `sandbox_id NULL`로 넣는다. 모두에게 보이고, 화면에는 지금처럼 `sample` 표시가 붙는다. persona 중 Circle 회원은 `provider='demo'` 구독 행을 가진다(라운지의 회원 표시용, 운영 숫자에는 안 셈). 실서비스 전환 때 설정 하나(`SHOW_PERSONAS=false`)로 숨긴다.
   - **Olivia는 `kind='template'`**: 어디에도 보이지 않고 데모 시작 때 복제 원본으로만 쓴다(데모 피드에 원본과 복제본이 함께 뜨지 않게).
   - **운영에서는 creator 역할을 아무에게도 주지 않는다**(해커톤 기간에 실제 SOO 계정 없음). SOO 화면은 데모로 보여 주고, creator 시험은 미리보기 배포(운영과 분리된 DB 브랜치)에서 한다 → 시험용 note·도전·글이 운영과 모든 데모에 새지 않는다.
4. **회원 여부는 계산한다:** `users.circle` 열을 없애고, `subscriptions`에 유효한 행(`status in (active, trialing)` 그리고 `current_period_end > now()`)이 있으면 회원이다.
5. **비공개 기본:** 참여의 기본 공개 범위는 `private`. 비공개 사진 파일은 본인과 그 사진을 볼 수 있는 크리에이터만 받을 수 있다(7-2).
6. 참여 기록은 도전 제목을 `title`로 함께 저장한다(도전이 바뀌거나 내려가도 과거 기록은 그대로 읽힘 — 송호현 구현 유지).

### 6-2. 표

```mermaid
erDiagram
  sandboxes ||--o{ users : "contains (guest only)"
  users ||--o{ attempts : writes
  users ||--o{ reactions : "writes (creator)"
  users ||--o{ likes : gives
  users ||--o{ votes : casts
  users ||--o{ messages : writes
  users ||--o{ message_hearts : gives
  users ||--o{ subscriptions : has
  users ||--o{ challenges : "creates (creator)"
  challenges ||--o{ attempts : "is joined by"
  attempts ||--o{ attempts : "retry of (parent)"
  attempts ||--o{ reactions : receives
  attempts ||--o{ likes : receives
  attempts ||--o{ messages : "attached to"
  messages ||--o{ message_hearts : receives
  polls ||--o{ poll_options : has
  polls ||--o{ votes : collects
  poll_options ||--o{ votes : "chosen in"
  plans ||--o{ subscriptions : "priced by"
```

| 표 | 열 (요지) | 비고 |
|---|---|---|
| `sandboxes` | `id uuid PK`, `created_at`, `expires_at` | 데모 방문자 1명 = 1행. 기본 24시간 |
| `users` | `id uuid PK`, `kind (real\|persona\|template\|guest)`, `role (fan\|creator)`, `identity_id text UNIQUE NULL`, `email NULL`, `name`, `color`, `sandbox_id → sandboxes ON DELETE CASCADE NULL`, `created_at` | 실제 사용자는 Identity `User.id`로 연결. guest는 `sandbox_id` 필수(체크 제약) |
| `challenges` | `id text PK`, `creator_id → users CASCADE`, `title`, `short`, `category_label`, `cover`, `time_label`, `description`, `tiny_text`, `full_text`, `ingredients jsonb`, `steps jsonb`, `status (draft\|scheduled\|live)`, `starts_on date NULL`, `is_starter bool`, `position int`, `created_at`, `updated_at` | 기본 도전 3개(`comfort`·`walk`·`note`, `is_starter=true`, 수정 불가)와 SOO가 만든 도전(`studio_challenges`)을 **한 표로 합친다**. 예약 기준은 지금처럼 Asia/Seoul 날짜 |
| `attempts` | `id uuid PK`, `user_id → users CASCADE`, `challenge_id → challenges`, `parent_id → attempts NULL`, `title`, `note`, `visibility (private\|community)`, `youtube_consent bool`, `sent_to_creator bool`, `path (soo\|pantry\|little)`, `image_key text NULL`, `image_url text`, `place text`, `seed_like_count int default 0`, `created_at` | 예시 사진은 `image_url`이 `/assets/...`, 업로드는 `image_key`(Blobs 키)와 `/api/uploads/<key>`. `seed_like_count`는 persona 사진의 예시 좋아요 수(실제 좋아요 행과 더해 보여 줌) |
| `reactions` (SOO note) | `id uuid PK`, `attempt_id → attempts CASCADE`, `creator_id → users CASCADE`, `text`, `created_at`, `updated_at`, `UNIQUE(attempt_id, creator_id)` | 지금처럼 사진 하나에 크리에이터 note 하나(다시 보내면 고침). 데모 SOO들이 같은 persona 사진에 각자 note를 남길 수 있게 크리에이터별로 구분 |
| `likes` | `user_id → users CASCADE`, `attempt_id → attempts CASCADE`, `created_at`, `PK(user_id, attempt_id)` | 모든 사진이 `attempts` 행이 되므로 외래키를 건다 |
| `polls` | `id text PK`, `question`, `status (open\|closed)`, `opens_at`, `closes_at NULL` | 투표 회차. 지금 투표 1개를 시드 |
| `poll_options` | `id text PK`, `poll_id → polls`, `label`, `image`, `position` | `walk`·`note` 두 선택지 시드 |
| `votes` | `poll_id → polls`, `user_id → users CASCADE`, `option_id → poll_options`, `updated_at`, `PK(poll_id, user_id)` | 회차마다 한 사람 한 표(바꿀 수 있음) |
| `messages` | `id uuid PK`, `channel text`, `user_id → users CASCADE`, `text`, `attempt_id → attempts NULL ON DELETE SET NULL`, `seed_heart_count int default 0`, `created_at`, 인덱스 `(channel, created_at)` | 사진 첨부를 이미지 주소 대신 **내 참여 기록 id**로 가리킨다(어느 도전인지 조인으로 바로 앎) |
| `message_hearts` | `user_id → users CASCADE`, `message_id → messages CASCADE`, `created_at`, `PK` | |
| `plans` | `id text PK`, `name`, `price_cents`, `currency`, `interval`, `stripe_price_id NULL` | `circle-monthly` $3.99 시드 |
| `subscriptions` | `id uuid PK`, `user_id → users CASCADE`, `plan_id → plans`, `provider (stripe\|demo\|extriver)`, `provider_customer_id NULL`, `provider_subscription_id UNIQUE NULL`, `status`, `current_period_end`, `cancel_at_period_end bool`, `created_at`, `updated_at` | 웹훅만 바꾼다. persona·guest 회원은 `provider='demo'` |
| `payment_events` | `id text PK (Stripe event id)`, `type`, `received_at` | 웹훅 중복 처리 방지 |
| `rate_hits` | `bucket text`, `window_start timestamptz`, `count int`, `PK(bucket, window_start)` | 앱 수준 요청 제한(9장). 오래된 행은 정리 함수가 지움 |

없어지는 것: `users.circle`, `studio_challenges`(→`challenges`), `demo_seed`(시드는 마이그레이션으로), 기존 `drizzle/`·`drizzle/sqlite/` 마이그레이션·`scripts/import-pglite.ts`(새 위치에서 새로 시작). 기존 로컬 데이터 이관은 하지 않는다(시연 데이터뿐).

### 6-3. 예시 콘텐츠 시드

- **지금 화면과 똑같이 재현하지 않고, 일관되게 정리해서 넣는다.** 지금 mock은 서로 어긋난다(같은 이름이 다른 도시·색으로 나옴, Today 예시 9명은 사진 벽에 없음, Studio 예시 약 30개는 사진 벽에서 만들어지고 일부는 벽에선 공개·Studio에선 비공개). 정리 원칙: persona 한 명 = 이름·도시·색 하나, Today 예시·Studio 요청·사진 벽은 모두 같은 `attempts` 행에서 나온다(`sent_to_creator`·`visibility`가 서로 맞게). 화면 모양은 같고 내용이 조금 달라질 수 있다.
- `src/lib/mock/`의 예시(사진 벽 112장·Today 예시 9개·Studio 요청 약 30개·라운지 대화·투표·기본 도전 3개·SOO 예시 note)를 **DML 마이그레이션 한 개**로 넣는다(Netlify 권장: 운영 데이터 변경도 마이그레이션으로). `ON CONFLICT DO NOTHING`으로 다시 돌려도 안전하게.
- SQL은 손으로 쓰지 않고 **스크립트가 mock 파일을 읽어 생성**한다(`scripts/generate-seed-migration.ts`). 생성된 SQL을 커밋한다. 문자열 id는 지금 mock id를 그대로 쓴다(예: `w2231521`, `helen`) → 화면의 링크·테스트가 덜 흔들린다. (이 경우 `attempts.id`는 `uuid`가 아니라 `text`로 둔다 — 빌더 판단.)
- persona 날짜는 "며칠 전" 값을 **마이그레이션 적용 시각(`now()`) 기준**으로 계산한다(시간이 지나면 예시가 조금씩 오래돼 보이는 것은 감수).
- 시드 후 `src/lib/mock/`에서 DB로 옮긴 데이터는 지운다. 코드에 남기는 것: 화면 전용 장식(지도 레이아웃 `map.ts`, Overview 예시 그래프 `overviewSample`, 라운지 "지금 들어와 있는 사람" 예시 `sampleMembers`)과 설정값(라운지 방 정의 `lounge`). 장식 예시는 데모 화면에서만 "sample"로 표시해 쓴다.

## 7. 서버 구조

### 7-1. 누가 쓰고 있는가 (세션)

`src/server/auth.ts`의 `currentUser()`가 유일한 입구다. 순서:

1. **실제 사용자:** (데모 쿠키가 없을 때) `@netlify/identity`의 `getUser()`가 사용자를 돌려주면 그 사용자. 처음 오면 `users`에 `kind='real'` 행을 만든다(이름·이메일은 Identity에서). `user.roles`에 `creator`가 있으면 `role='creator'`(매 요청 동기화). 토큰이 만료됐으면 화면 쪽에서 `refreshSession()` 후 다시 시도.
2. **데모 방문자:** 서명된 쿠키 `withsoo_demo`(샌드박스 id + 지금 보는 쪽 `fan|creator`, HMAC 비밀키 `DEMO_SESSION_SECRET`)가 있고 샌드박스가 아직 살아 있으면 그 guest 사용자. **데모 쿠키가 있으면 Identity보다 먼저 본다** — Google로 로그인한 심사위원도 「Try the demo」를 누르면 데모(SOO 화면 포함)로 들어가고, 배너의 「Exit demo」로 쿠키를 지우면 원래 계정으로 돌아온다.
3. 둘 다 없으면 **로그인 안 됨** → 앱 화면은 `/login`으로 보낸다(빌더 판단: 로그인 전 둘러보기 화면은 만들지 않음 — 「Try the demo」가 한 번의 클릭이라 대신한다). `/login`에는 「Continue with Google」(`oauthLogin('google')`)과 「Try the demo」 두 버튼(송호현의 `SocialLogin` UI에 버튼 하나 추가). 로그인 후 돌아오는 첫 화면에서 `handleAuthCallback()`.

`requireCreator()`는 `role='creator'`만 통과. 데모 SOO는 **자기 샌드박스 안의 기록과 persona 기록에만** note를 보낼 수 있다(6-1 규칙 1로 실제 팬 기록은 아예 안 보임).

**데모 시작(`POST /api/demo`, 경로가 있어야 Netlify 요청 제한을 걸 수 있어 서버 함수 대신 route handler):** 만료된 샌드박스 정리(아래 7-5) → 샌드박스 생성 → guest 팬(이름 "Guest", Circle 회원 `provider='demo'`) + guest SOO 생성 → **Olivia persona의 기록(참여 4개·note 1개·라운지 메시지 1개)을 guest 팬 것으로 복제** → 쿠키 발급 → `/`로 이동. 화면의 「Soo's studio (demo)」 링크는 쿠키의 `fan|creator`만 바꾼다. 같은 샌드박스라 "팬으로 사진 보내기 → SOO로 note 보내기 → 팬 알림 확인" 한 바퀴를 혼자 시연할 수 있다.

**결제 시연:** guest 팬은 회원 상태로 시작한다(모든 기능이 바로 보이게). Circle에서 해지 후 다시 가입하면 **실제 Stripe 테스트 결제창**으로 간다(테스트 카드 안내를 데모 배너에 표시).

### 7-2. 사진

- `POST /api/uploads`(route handler, 서버 함수 아님): 로그인 확인 → 형식(JPG/PNG/WebP)·크기 검사 → **Netlify Blobs**에 저장. 크기 한도는 **4MB**(Netlify 함수 실효 한도 4.5MB 아래). 브라우저는 이미 긴 변 1280px JPEG로 줄여 보낸다(`prepareImage.ts`).
- 스토어 이름은 환경 변수 `UPLOADS_STORE`로 배포 환경별로 나눈다(운영 `uploads`, 미리보기·로컬 `uploads-preview`) → 미리보기가 운영 사진을 덮어쓰지 못하게. 읽기는 `consistency:'strong'`(올리자마자 미리보기를 보여 주므로).
- 키: 실제 사용자 `u/<userId>/<uuid>.<ext>`, 데모 `sandbox/<sandboxId>/<uuid>.<ext>`.
- `GET /api/uploads/<key>`: 키로 참여 기록을 찾아 **공개 사진이면** 누구나(긴 캐시), **비공개면** 본인, 그 기록을 볼 수 있는 크리에이터, 그리고 **그 사진이 붙은 라운지 메시지를 볼 수 있는 Circle 회원**만(`Cache-Control: private, no-store`). 그 외 404. 라운지에 사진을 붙이는 것은 팬이 직접 고른 공유라서 회원에게 연다. 참여로 저장되기 전 방금 올린 사진은 올린 사람만.
- `src/server/storage.ts`의 `saveImage`/`readImage`/`deleteImagesByPrefix` 세 함수 뒤에 숨긴다.

### 7-3. 결제

- `PaymentProvider` 인터페이스(`createCheckout`, `createPortal`, `parseWebhook`) 뒤에 `StripeProvider`(테스트 모드). 수상 후 `ExtriverProvider`로 교체.
- `joinCircle()`은 결제창 주소를 돌려준다(화면은 받은 주소로 이동 — 송호현 화면에서 바뀌는 유일한 동작, 미리 공유). `leaveCircle()`은 Stripe 고객 포털 주소. guest·persona의 `provider='demo'` 구독은 결제사를 거치지 않고 DB에서 바로 켜고 끈다(guest가 다시 가입할 때만 Stripe 테스트 결제창).
- `POST /api/webhooks/stripe`: `await req.text()`로 서명 검증 → `payment_events`로 중복 거름 → `checkout.session.completed`, `customer.subscription.updated|deleted`, `invoice.payment_failed`로 `subscriptions` 갱신. **화면이 성공 페이지를 봤다고 회원 처리하지 않는다.** Checkout 세션에 앱 `user_id`를 실어 보내 연결한다.
- 웹훅은 운영 주소에만 등록한다. 미리보기 DB에는 반영되지 않으므로 결제 시험은 운영(테스트 모드)에서 한다.

### 7-4. DB 접속

- 앱: `drizzle({ schema })` from `drizzle-orm/netlify-db`(모듈 범위에서 한 번). 테스트: `@netlify/database-dev`가 띄운 DB에 같은 마이그레이션 적용. `getDb()`는 둘 중 하나를 고르는 얇은 함수로 남긴다.
- 쿼리는 `src/server/actions.ts`(+`catalog.ts`)에 모여 있다. 샌드박스 가시성 조건은 **한 곳의 헬퍼**(`visibleTo(viewer)`)로 만들어 모든 조회에 쓴다(빠뜨림 방지 테스트 포함).
- 여러 행을 함께 바꾸는 곳(데모 시작의 복제, 웹훅)은 트랜잭션. `db.transaction()`이 어댑터에서 안 되면 `db.pool`로.

### 7-5. 정리 작업 (DB 사용 한도를 아끼는 방식)

- **DB를 깨우지 않는 것이 원칙**(Free 월 48 CU·시간). 정기 작업이 DB를 자주 깨우면 그 자체로 한도를 쓴다(매시간이면 하루 2 CU·시간).
- 그래서 만료 샌드박스 정리는 **데모가 시작될 때 같은 요청 안에서** 한다(DB가 이미 깨어 있음).
- 그래도 데모가 한동안 안 열릴 때를 위해 예약 함수 `cleanup`을 **하루 1회**(UTC 18:00 = 한국 새벽 3시) 둔다: 만료 샌드박스의 사진 삭제(`sandbox/<id>/` 접두어) → 샌드박스 행 삭제(연쇄) → 오래된 `rate_hits` 삭제. 30초 안에 끝나도록 한 번에 최대 N개.

## 8. 로컬 개발

- `netlify dev`로 실행(Next 개발 서버 + 로컬 Postgres). 마이그레이션 적용은 `netlify database migrations apply`(README에 한 줄).
- 로컬에서는 「Try the demo」로 확인한다(운영과 같은 길). 실제 사용자 경로는 개발 전용 스위치 `DEV_FAKE_IDENTITY=<email>`로 흉내(`NODE_ENV=production`이면 무시). 실제 Google 로그인은 미리보기 배포에서 시험.
- 송호현 안내: Netlify CLI 설치 → `netlify link` → `netlify dev`. Netlify 팀에 송호현 초대(크레딧 플랜은 인원 요금 없음).

## 9. 운영·배포 (DevOps 가산점)

| 공고 항목 | 할 것 |
|---|---|
| 확장 | 서버를 상태 없이(세션=Identity 쿠키·서명 쿠키, 파일=Blobs, 데이터=Netlify DB) → Netlify 함수가 요청량에 맞춰 늘어남. 정적 파일·공개 사진은 CDN 캐시. DB는 Free 1 CU 고정 → 문서에 "홍보 전 플랜 올려 자동 확장 켜기"를 계획으로 적는다 |
| CI/CD | GitHub Actions: 타입검사 → lint → Vitest → 빌드. Netlify는 Git에서 직접 빌드: PR마다 **미리보기 배포(무료)** + 미리보기 DB 브랜치, `main` 병합 시 정식 배포(마이그레이션 자동 적용). `main` 보호 규칙(검사 통과 필수) |
| 모니터링 | `GET /api/health`(가벼움: DB를 안 깨움, 앱 버전·시각만) → 외부 업타임 감시가 5분마다 호출하고 실패 시 메일. `GET /api/health?deep=1`(DB·Blobs 확인)은 배포 직후 CI에서 1회만. Sentry로 서버·브라우저 오류와 알림. Netlify 함수 로그. 크레딧 사용량 메일(자동)·대시보드 일일 확인 |
| 복원력 | 부하 시험(k6) 1회 — 미리보기 대상, 데모 시작·Today·사진 벽 경로, 결과를 문서에. 공개 사진·정적 파일 캐시. 요청 제한(아래). 되돌리기 = Netlify 즉시 롤백(무료) + 마이그레이션은 추가만(되돌려도 안 깨짐) |
| 요청 제한 | Netlify 규칙 2개: ① `/api/demo` ② `/api/uploads`. 어댑터 경로에 적용되는지 첫 미리보기에서 확인하고, 안 되면 앱 수준 제한으로 대체. 앱 수준(`rate_hits` 표): 데모 시작은 IP당 시간당 N회, 쓰기 서버 함수(참여·메시지·note·도전 저장)는 사용자당 분당 N회. Stripe 결제창 생성도 사용자당 제한 |
| 유지보수 | Dependabot(주 1회), DB 백업은 Netlify 스냅샷(보존 기간 확인), 데모 샌드박스 자동 정리, 담당 2인·연락 방법 문서 |
| 문서 | `docs/ARCHITECTURE.md`(구성도·데이터 흐름·샌드박스), `docs/OPERATIONS.md`(위 표의 실제 설정·대시보드·되돌리는 법·한도) → 제출물 「기술 문서」로 사용 |

크레딧·DB 한도 운영:
- 평소 작업은 PR 미리보기(0 크레딧)로 확인, 정식 배포는 `main` 병합 때만. 송호현에게 `main` 직접 push 대신 PR 흐름을 부탁한다(push 1회 = 15 크레딧).
- 업타임 감시가 DB를 깨우면 하루 24 CU·시간 → 이틀 만에 월 한도. **그래서 기본 헬스체크는 DB를 건드리지 않는다.**
- DB 깨어 있는 시간이 24시간(월 한도 50%)을 넘으면 사용자에게 알리고 플랜 상향 여부를 정한다(11장 사용자 결정).

## 10. 순서 (실작업 4일)

| 날 | 할 일 | 끝났다고 보는 기준 |
|---|---|---|
| 11/30 | Drizzle 1.0 베타 + `netlify-db` 어댑터 연결 확인(안 되면 대안), 새 스키마·마이그레이션·시드 생성 스크립트, `actions.ts` 내부를 새 표로 이식, 테스트 이식 | 로컬 `netlify dev`에서 기존 화면이 모두 뜸(데모 세션으로), 테스트 통과 |
| 12/1 | 데모 샌드박스(시작·복제·가시성·정리), Netlify Identity 로그인, Blobs 사진 저장·접근 제어. Netlify Git 연결 → **첫 정식 배포 → 사이트 Public 전환** | 미리보기·운영에서 Google 가입·데모 둘러보기 둘 다 됨, 두 데모 창이 서로 안 보임, 비공개 사진이 남에게 404 |
| 12/2 | Stripe 테스트 결제·웹훅, GitHub Actions, `main` 보호, `/api/health`, Sentry | PR 하나가 검사→미리보기→병합→정식 배포까지 자동, 테스트 카드로 가입→웹훅→회원 |
| 12/3 | 요청 제한, 부하 시험, 업타임 감시, 정리 예약 함수, 운영 문서 | 문서의 모든 항목이 실제 설정과 일치 |
| 12/4 | 기능 동결, 예비일(데모 영상·피치 지원) | |

## 11. 사용자가 해 줄 것 (계정·설정)

- Netlify Usage & billing에서 **쿠폰 크레딧 만료일** 확인.
- **DB 플랜 (사용자 결정, 11/29):** Free로 시작한다. Free는 크레딧 잔액과 무관하게 DB 하나가 청구 기간(11/29~12/28)마다 **깨어 있을 수 있는 시간이 48시간**(1 CU 고정 × 48 유닛)이다. 전경연이 매일 사용량을 확인하고, **24시간(50%)을 넘으면 사용자에게 알린다 → 그때 Personal(제한 없음, 유료) 상향 여부를 정한다.** 미리보기 DB 브랜치 시간이 같은 한도에 합쳐지는지 문서에 없으므로 개발·시험은 로컬 DB를 기본으로 하고 미리보기 DB는 꼭 필요할 때만 쓴다.
- Stripe 계정(테스트 모드) → 키를 Netlify 환경 변수로만 저장.
- Sentry 계정, 업타임 감시 서비스 계정(무료).
- Netlify 대시보드: Identity 켜기·Google 공급자 켜기(기본 설정)·가입 방식 Open, 본인 계정에 `creator` 역할(시험용), 12/1 사이트 Public 전환.
- GitHub `kako-labs/with-soo`: Netlify 앱 연결 승인, `main` 보호 규칙(조직 권한 필요 시 송호현).
- 송호현에게 공유: `actions.ts` 계약 유지, `joinCircle()`/`leaveCircle()` 반환값 변경, PR 흐름, `netlify dev`, Netlify 팀 초대.

## 12. 위험과 대응

| 위험 | 대응 |
|---|---|
| Free DB 월 48 CU·시간 한도, 도달 시 동작 불명. 화면이 열려 있는 동안 주기 갱신(라운지 20초)이 DB를 계속 깨움 → 탭 하나를 하루 열어 두면 24 CU·시간. 심사 기간(공고에 없음)이 길면 더 위험 | DB를 깨우는 정기 호출 금지(7-5, 9장), 숨겨진 탭은 갱신 중지·포커스 재조회 최소 간격(2장 목표 6). 사용량 매일 확인, **50% 넘으면 플랜 상향**(11장 사용자 결정) |
| Drizzle 1.0 베타 + 어댑터 미검증 | 첫날 가장 먼저 연결 확인. 안 되면 `getConnectionString()` + `pg`(문서화된 대안) |
| Next 16 `partialPrefetching` 미문서 | 첫 미리보기 배포에서 확인, 문제 시 해당 설정만 끄고 송호현에게 알림 |
| 요청 제한 규칙이 Next 경로에 안 먹을 수 있음 | 앱 수준 제한(`rate_hits`)을 기본으로 함께 둔다 |
| Public 전환 후 미리보기 링크와 미리보기 DB(운영 복제)가 공개됨 | 해커톤 기간 실제 사용자 데이터는 거의 없음. 문서에 위험으로 기록, 실서비스 땐 미리보기 보호 |
| 쿠폰 크레딧 만료·소진 시 사이트 정지 | 만료일 확인, 정식 배포 횟수 관리, 사용량 메일 |

## 13. 빌더에게 맡기는 것

- 열 이름 세부, `attempts.id` 등 키 타입(시드 id 유지 여부), Drizzle 스키마 작성 방식, 쿼리 작성 방식.
- 데모 배너·`/login` 「Try the demo」 버튼 문구와 위치(송호현 UI 톤에 맞춤).
- 요청 제한 수치(처음엔 보수적으로, 문서에 기록), 정리 함수의 한 번 처리량.
- 테스트 구조. 단, **샌드박스 가시성(목록·개수 모두)·비공개 사진 접근·웹훅 중복·회원 계산·데모 시작 복제**는 반드시 테스트.
