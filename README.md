# with soo

LOVE SOO 팬이 SOO가 한 일을 같이 해 보고, 사진을 올리고, SOO의 반응을 받는 웹앱입니다.
Extriver Hack the Audience 2026 출품작.

- 스택: Next.js (App Router) + TypeScript
- 설계·조사 문서: [kako-labs/extriver-hackathon](https://github.com/kako-labs/extriver-hackathon) (`설계/개발-설계.md`)
- 이 레포에는 코드만 둡니다.

## 팀 미리보기

Node.js 20.9 이상이 필요합니다. 저장소 접근 권한이 있는 팀원은 아래 명령으로 각자 컴퓨터에서 실행할 수 있습니다.

```bash
git clone --branch codex/together-challenge-branches https://github.com/kako-labs/with-soo.git with-soo-preview
cd with-soo-preview
npm ci
npm run demo
```

터미널에 표시된 주소(기본 `http://127.0.0.1:3000`)로 들어가세요. Windows PowerShell에서 npm 스크립트 실행이 차단되면 `npm.cmd ci`와 `npm.cmd run demo`를 사용하세요.

- **Today**에서 **How to make it**은 레시피를, **Share my photo**는 사진 올리기를 엽니다. 샘플 사진으로 저장한 뒤 **View my moment**로 방금 저장한 사진을 확인할 수 있습니다.
- **Together**에서 카드 스택을 위아래로 드래그해 챌린지와 연결된 사진을 둘러보세요.
- **My story**의 스탬프와 지도는 10월·11월 가상 기록으로 채웠습니다. 상단 알림에서 SOO 메모를 누르면 해당 사진이 열립니다.

미리보기는 이 컴퓨터의 `.data/team-preview/`에 가상 기록과 테스트용 업로드를 저장합니다. 별도 DB 설치나 계정 키는 필요 없습니다.

## 실행

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

- 기록(참여 사진·반응·좋아요·투표·구독 여부)은 **DB에 저장**합니다. 설정이 없으면 내 컴퓨터 파일 DB(PGlite, `.data/`)를 쓰므로 설치할 것이 없습니다. 설정은 `.env.example`.
- 도전·가상 팬 사진·지도 예시는 아직 mock(`src/lib/mock/`). 로그인은 데모(Olivia/Soo), 결제는 없음.
- **인프라 연결은 [`HANDOFF.md`](HANDOFF.md)** — 무엇을 어디서 바꾸면 되는지.
- 회사망처럼 npm이 인증서 오류(`UNABLE_TO_VERIFY_LEAF_SIGNATURE`)를 내면 `NODE_OPTIONS=--use-system-ca`를 붙여 실행하세요.

## 구조

| 위치 | 내용 |
|---|---|
| `src/app/` | 화면 주소: `/` Today · `/together` · `/me` My story · `/me/map` 참여 지도 · `/circle` · `/studio` 크리에이터 화면 |
| `src/components/` | 화면별 컴포넌트 (today, challenge, compose, together, story, map, circle, studio, global, shell, ui) |
| `src/lib/types.ts` | 데이터 모양 |
| `src/lib/mock/` | mock 데이터 (도전, 팬 결과, 지도, Circle) |
| `src/lib/preview-state.tsx` | 화면 쪽 상태. 서버 함수(`src/server/actions.ts`)를 부른다 |
| `src/server/` | DB(`db/`), 서버 함수(`actions.ts`), 로그인 자리(`auth.ts`), 사진 저장(`storage.ts`) |
| `drizzle/` | DB 표 SQL (앱 시작 시 자동 적용) |
| `src/styles/` | 시안 CSS 그대로 |
| `reference/prototype-dist/` | 원본 HTML 시안 소스 (옮길 때 참고용) |
