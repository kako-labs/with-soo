# with soo

LOVE SOO 팬이 SOO가 한 일을 같이 해 보고, 사진을 올리고, SOO의 반응을 받는 웹앱입니다.
Extriver Hack the Audience 2026 출품작.

- 스택: Next.js (App Router) + TypeScript
- 설계·조사 문서: [kako-labs/extriver-hackathon](https://github.com/kako-labs/extriver-hackathon) (`설계/개발-설계.md`)
- 이 레포에는 코드만 둡니다.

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
