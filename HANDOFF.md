# 인계 메모 (2026-11-30, 전경연 → 송호현)

임시 로컬 구성(SQLite·로컬 사진·데모 쿠키)을 **Netlify 실서비스 구성**으로 바꿨습니다. 화면 디자인은 그대로이고, 연결에 필요한 곳만 고쳤습니다.

- 운영: <https://with-soo.netlify.app> (로그인 화면의 **Try the demo**로 바로 둘러볼 수 있음)
- 구조: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · 운영: [`docs/OPERATIONS.md`](docs/OPERATIONS.md) · 설계: [`docs/superpowers/specs/2026-11-29-netlify-infra-design.md`](docs/superpowers/specs/2026-11-29-netlify-infra-design.md)
- 배포 기록: [`docs/CHANGELOG.md`](docs/CHANGELOG.md) · 운영 상태를 어디서 보는지: [`docs/OPERATIONS.md` → Where to look](docs/OPERATIONS.md#where-to-look)

## 로컬 실행이 바뀌었습니다

```bash
npm i -g netlify-cli
npm ci
netlify link                          # 프로젝트 with-soo (Netlify 팀 초대 필요 → 전경연에게)
netlify dev                           # http://localhost:8888
netlify database migrations apply     # 다른 터미널에서, 처음 한 번과 마이그레이션 추가 때
```

- 로컬에서는 Google 로그인이 안 됩니다. **Try the demo**로 확인하세요. 로그인 사용자처럼 보려면 `.env`에 `DEV_FAKE_IDENTITY=you@example.com`.
- `npm test`는 테스트마다 메모리 Postgres를 띄웁니다(설치 필요 없음).

## 화면 코드에서 바뀐 것

| 무엇 | 바뀐 점 |
|---|---|
| `src/server/actions.ts` | 함수 이름·입력은 그대로. `loadState()`는 로그인 안 됐으면 `null`, `joinCircle()`/`leaveCircle()`은 `{ redirect }`(Stripe 결제창·포털 주소)를 돌려줌 |
| `PreviewState` | `poll`(지금 열린 투표), `viewer`(이름·데모 여부·역할) 추가 |
| 투표 선택지 | `@/lib/mock/circle` 대신 `usePollOptions()` (DB의 투표) |
| `/login` | Google 버튼 연결, 「Try the demo」 버튼 |
| 셸 | 데모 배너 + Exit demo, Studio 전환은 데모 쿠키를 바꾸는 버튼 |
| 라운지 | 탭이 숨겨지면 20초 갱신을 멈춤 (DB 사용 시간 절약) |
| 예시 데이터 | `src/lib/mock/`의 예시는 DB 시드로 옮김(원본은 `scripts/seed/source/`). 남은 mock: `map.ts`, `chat.ts`의 라운지 설정·온라인 목록 |

## 11/30 QA 후 화면에서 바뀐 것 (#16, #17 · 확인 부탁)

운영 브라우저 QA에서 찾은 문제를 고치면서 화면 문구와 배치도 일부 바꿨습니다. 디자인과 문구는 송호현 님 담당이라 한 번 봐 주세요.

| 무엇 | 바뀐 점 |
|---|---|
| 화면 아래쪽 여백 | 무료 플랜에는 오른쪽 아래에 "Powered by Netlify" 배지가 고정으로 뜨고, 끌 수 없습니다. 배지가 있을 때만 하단 탭, 고정 버튼, 푸터, 시트 버튼, 라운지 입력창, 알림을 배지 높이(64px)만큼 올립니다. `NetlifyBadgeSpace`가 `<html data-nl-badge="on">`을 붙이고, 여백은 `src/styles/additions.css`의 `--nl-badge-space`입니다 |
| 상단 계정 버튼 | 데모 방문자에게는 **Sign in**(데모를 끝내고 `/login`으로), 로그인 사용자에게는 **Sign out**이 보입니다 (`HeaderAccount`) |
| 데모 배너 | 모바일에서는 한 줄로 줄였습니다(부가 설명 숨김) |
| `/login` | "Back to home ↗" 링크를 없앴습니다(로그인 전에는 다시 `/login`으로 돌아오기 때문). **Try the demo**는 누르면 "Starting the demo…"가 표시되고, 두 번 눌러도 한 번만 시작합니다 |
| Circle 가입·해지 | Stripe 테스트 모드 문구로 바꿨습니다: "Test mode · card 4242 4242 4242 4242, no real charge", "Continue to checkout", "Leave Circle". 결제창으로 넘어가기 전에 성공 알림을 띄우지 않습니다 |
| Today | 오늘 올린 사람이 없으면 "N people shared this week"를 보여 줍니다(예시 포함) |
| 데모 SOO Overview | "Sample" 표시와 함께 예시 매출, 회원 수, 회원·매출 추이 그래프가 나옵니다(`src/lib/studio-sample.ts`). 실제 크리에이터 계정은 실제 숫자만 봅니다 |
| 예시 사진 | `public/assets`의 16장을 다시 압축했습니다(긴 변 1200px 이하, 3.1MB → 1.9MB) |

**화면 아래에 고정되는 UI를 새로 만들 때는 아래 여백이나 `bottom`에 `var(--nl-badge-space)`를 더해 주세요.** 안 그러면 배지에 가려 눌리지 않습니다.

## 작업 방식 부탁

- **main에 직접 push하지 말고 PR로 올려 주세요.** main에 합쳐지면 자동으로 운영 배포되고, 운영 배포는 1회에 Netlify 크레딧 15를 씁니다. PR에서는 검사만 돕니다.
- GitHub Actions는 조직의 이번 달 사용량이 끝나 12/1~2쯤까지 멈춰 있습니다. 그 사이 배포는 전경연이 `npm run release`로 합니다.
- **DB 표를 바꿀 때**: `src/server/db/schema.ts` 수정 → `npm run db:generate` → 생성된 `netlify/database/migrations/<번호>_<이름>/` 커밋. **이미 운영에 적용된 마이그레이션 파일은 고치거나 지우면 배포가 실패합니다.** 예시 데이터를 바꾸려면 새 마이그레이션을 추가하세요.
- 데모 방문자와 실제 사용자는 서로 보이지 않게 되어 있습니다. 서버에서 새 조회를 만들 때는 `visibleAuthor(viewer)` 조건을 꼭 붙여 주세요(`src/server/db/visibility.ts`).

## 남은 일

- [x] Stripe 테스트 결제와 Google 로그인 운영 확인 (11/30 완료)
- [ ] 전경연:
  - ~~Sentry DSN 등록~~ (12/1 완료: 프로젝트 `dayink/with-soo`, 새 이슈마다 메일)
  - ~~업타임 감시 등록~~ (12/1 완료: Sentry 업타임 모니터가 `/api/health`를 5분마다 확인하고, 15분 동안 실패하면 메일)
  - Stripe 공개 상호명과 adaptive pricing 설정
  - 송호현 님 Netlify 팀 초대
- [ ] GitHub Actions 한도가 풀리면(12/1~2) CI를 다시 실행
- [ ] Netlify DB 사용 시간을 매일 확인: 무료 플랜은 11/29~12/28에 48시간까지라, 절반이 되면 유료 전환을 결정합니다.
- Dependabot:
  - 큰 버전 업그레이드 PR #3~#9는 닫았습니다.
  - #13(React 19.3.1 등)은 제출 뒤에 합칩니다.
  - #14(drizzle-kit rc)는 합치지 않습니다. Netlify가 beta 어댑터를 요구합니다.
