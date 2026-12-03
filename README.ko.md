# with soo

LOVE SOO 팬이 SOO가 한 일을 같이 해 보고, 사진을 올리고, SOO의 note를 받는 웹앱입니다.
Extriver Hack the Audience 2026 출품작. Netlify에서 운영합니다.

- English (심사위원용): [README.md](README.md) · 팬 조사: [`docs/AUDIENCE.md`](docs/AUDIENCE.md) · 비즈니스 모델: [`docs/BUSINESS.md`](docs/BUSINESS.md) · 데모 영상 안내: [`docs/DEMO_VIDEO.md`](docs/DEMO_VIDEO.md)
- 설계·조사 문서: [kako-labs/extriver-hackathon](https://github.com/kako-labs/extriver-hackathon) (비공개)
- 라이선스: 코드는 [MIT](LICENSE). 사진, 썸네일, 글꼴은 [README.md](README.md#credits-and-content-use)의 출처별 조건을 따릅니다.
- 운영 주소: <https://with-soo.netlify.app>
- 데모 영상(2분 52초): <https://youtu.be/DHpnxmKUonA>
- 피치 덱(12장, PDF): [`docs/with-soo-pitch-deck.pdf`](docs/with-soo-pitch-deck.pdf)
- 구조: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · 운영(DevOps)·모니터링: [`docs/OPERATIONS.md`](docs/OPERATIONS.md) · 인계: [`HANDOFF.md`](HANDOFF.md) · 배포 기록: [`docs/CHANGELOG.md`](docs/CHANGELOG.md)
- 인프라 설계: [`docs/superpowers/specs/2026-11-29-netlify-infra-design.md`](docs/superpowers/specs/2026-11-29-netlify-infra-design.md)

## 로컬 실행

Node.js 24와 Netlify CLI가 필요합니다.

```bash
npm i -g netlify-cli
npm ci
netlify link                          # 처음 한 번 (프로젝트: with-soo)
netlify dev                           # http://localhost:8888 (Next + 로컬 Postgres)
netlify database migrations apply     # 다른 터미널에서, 처음과 마이그레이션이 추가될 때
```

- 로그인 화면의 **Try the demo**를 누르면 방문자 전용 데모(가상 팬 Olivia의 기록 복사본)로 들어갑니다. 화면 아래 **Soo's studio (demo)**로 SOO 관리자 화면도 볼 수 있습니다.
- Google 로그인(Netlify Identity)은 로컬에서 동작하지 않습니다(미리보기 배포도 없음). 운영 주소에서 확인하세요. 로컬에서 로그인한 사용자처럼 보려면 `.env`에 `DEV_FAKE_IDENTITY=you@example.com`.

```bash
npm test          # Vitest (테스트마다 메모리 Postgres를 띄움)
npm run release   # main에서: 검사 → 운영 배포 → 스모크 테스트 (Actions가 멈췄을 때)
npx tsc --noEmit  # 타입 검사 (처음엔 `npx next typegen` 먼저)
npm run lint
npm run build
```

## 데이터

| 무엇 | 어디에 |
|---|---|
| DB | Netlify Database (Postgres) + Drizzle. 스키마 `src/server/db/schema.ts`, 마이그레이션 `netlify/database/migrations/` (배포 때 자동 적용, 적용된 파일은 수정·삭제 금지) |
| 예시 콘텐츠 | 시드 마이그레이션 `*_seed_examples` (생성 스크립트 `scripts/seed/`) |
| 사진 | Netlify Blobs (`UPLOADS_STORE`), `/api/uploads/<key>`로 권한 확인 후 제공 |
| 로그인 | Netlify Identity(Google) + 방문자별 데모 세션(24시간) |

스키마를 바꿀 때: `schema.ts` 수정 → `npm run db:generate` → 생성된 폴더 커밋.

## 구조

| 위치 | 역할 |
|---|---|
| `src/app/` | 페이지, `/api/uploads`, `/api/demo` |
| `src/components/` | 팬·라운지·관리자 화면 |
| `src/lib/` | 화면 상태(`preview-state.tsx`), 타입, 도전 날짜 규칙, Identity 클라이언트 |
| `src/server/actions.ts` | 화면이 부르는 서버 함수 (사용자 확인 후 `reads.ts`/`writes.ts`로) |
| `src/server/auth.ts`, `session.ts` | 누가 쓰는지 (데모 쿠키 → Identity) |
| `src/server/db/` | 스키마, 연결, 가시성 규칙(`visibility.ts`) |
| `src/server/demo.ts`, `storage.ts`, `images.ts` | 데모 샌드박스, Blobs 저장, 사진 접근 권한 |
| `netlify/` | DB 마이그레이션 |
| `reference/prototype-dist/` | 원본 HTML 시안 (참고용) |
