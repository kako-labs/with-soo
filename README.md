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

- 지금은 **mock 데이터 + 브라우저 저장(localStorage)** 으로 동작합니다. DB·로그인·결제·사진 서버 저장은 아직 없습니다.
- 회사망처럼 npm이 인증서 오류(`UNABLE_TO_VERIFY_LEAF_SIGNATURE`)를 내면 `NODE_OPTIONS=--use-system-ca`를 붙여 실행하세요.

## 구조

| 위치 | 내용 |
|---|---|
| `src/app/` | 화면 주소: `/` Today · `/together` · `/me` My story · `/me/map` 참여 지도 · `/circle` · `/studio` 크리에이터 화면 |
| `src/components/` | 화면별 컴포넌트 (today, challenge, compose, together, story, map, circle, studio, global, shell, ui) |
| `src/lib/types.ts` | 데이터 모양 |
| `src/lib/mock/` | mock 데이터 (도전, 팬 결과, 지도, Circle) |
| `src/lib/preview-state.tsx` | 좋아요·저장·내 기록 등 저장 — **DB 연결 시 이 파일을 바꾼다** |
| `src/styles/` | 시안 CSS 그대로 |
| `reference/prototype-dist/` | 원본 HTML 시안 소스 (옮길 때 참고용) |
