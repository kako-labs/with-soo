# 인계 메모 (2026-11-30, 전경연 → 송호현)

임시 로컬 구성(SQLite·로컬 사진·데모 쿠키)을 **Netlify 실서비스 구성**으로 바꿨습니다. 화면 디자인은 그대로이고, 연결에 필요한 곳만 고쳤습니다.

- 운영: <https://with-soo.netlify.app> (로그인 화면의 **Try the demo**로 바로 둘러볼 수 있음)
- 구조: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · 운영: [`docs/OPERATIONS.md`](docs/OPERATIONS.md) · 설계: [`docs/superpowers/specs/2026-11-29-netlify-infra-design.md`](docs/superpowers/specs/2026-11-29-netlify-infra-design.md)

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

## 작업 방식 부탁

- **main에 직접 push하지 말고 PR로 올려 주세요.** main에 합쳐지면 자동으로 운영 배포되고, 운영 배포는 1회에 Netlify 크레딧 15를 씁니다. PR에서는 검사만 돕니다.
- GitHub Actions는 조직의 이번 달 사용량이 끝나 12/1~2쯤까지 멈춰 있습니다. 그 사이 배포는 전경연이 `npm run release`로 합니다.
- **DB 표를 바꿀 때**: `src/server/db/schema.ts` 수정 → `npm run db:generate` → 생성된 `netlify/database/migrations/<번호>_<이름>/` 커밋. **이미 운영에 적용된 마이그레이션 파일은 고치거나 지우면 배포가 실패합니다.** 예시 데이터를 바꾸려면 새 마이그레이션을 추가하세요.
- 데모 방문자와 실제 사용자는 서로 보이지 않게 되어 있습니다. 서버에서 새 조회를 만들 때는 `visibleAuthor(viewer)` 조건을 꼭 붙여 주세요(`src/server/db/visibility.ts`).

## 남은 일

- Stripe 테스트 결제 흐름 브라우저 확인 (전경연)
- 업타임 감시·Sentry 계정 연결 (전경연)
- Dependabot이 처음에 연 큰 버전 업그레이드 PR(#3~#9)은 합치지 않고 정리 예정
