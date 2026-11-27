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

## SOO 관리자 화면 보기 (11/27)

로그인은 아직 데모라서 **주소만 열면 SOO(크리에이터) 계정으로 들어간다.** 따로 만들 계정·비밀번호 없음.

1. `npm install` → `npm run dev`
2. 브라우저에서 **http://localhost:3000/studio**
   - 팬 앱(`/`) 맨 아래 「Soo’s studio (demo) →」 링크로도 들어간다. 관리자 화면 아래 「← Fan app (demo)」로 돌아온다.
3. 메뉴 세 개
   - **Overview** `/studio` — 매출·구독자·주간 사진(눌러서 그래프 전환), 답장 기다리는 수, 도전별 표, 다음 도전 투표
   - **Inbox** `/studio/inbox` — 팬 사진 카드 더미. 카드를 아무 방향으로 끌어 넘기고(←/→ 키도), 옆에서 note를 보낸다. 보낸 것은 Sent 탭
   - **Challenges** `/studio/challenges` — 도전 목록과 새 도전 등록(사진·제목·분야·이야기·준비물·순서, 지금 공개/날짜 예약/임시 저장)
- 회원 수·매출·사진 합계, 팬 요청 약 30건은 **예시 데이터**다(화면에 표시). 팬 앱에서 Olivia로 「send to Soo」를 체크해 올린 사진은 실제로 Inbox에 들어온다.
- 새로 등록한 도전은 아직 팬 앱 Today에는 안 뜬다(팬 앱은 `src/lib/mock/challenges.ts`를 읽음).
- 데모 기록을 처음 상태로: 서버를 끄고 `.data` 폴더를 지운 뒤 다시 켠다. DB 표는 앱이 켜질 때 `drizzle/` SQL로 자동으로 맞춰진다.

## 구조

| 위치 | 내용 |
|---|---|
| `src/app/` | 화면 주소: `/` Today · `/together` · `/me` My story · `/me/map` 참여 지도 · `/circle` · `/lounge` · `/studio` 관리자(Overview·Inbox·Challenges) |
| `src/components/` | 화면별 컴포넌트 (today, challenge, compose, together, story, map, circle, studio, global, shell, ui) |
| `src/lib/types.ts` | 데이터 모양 |
| `src/lib/mock/` | mock 데이터 (도전, 팬 결과, 지도, Circle) |
| `src/lib/preview-state.tsx` | 화면 쪽 상태. 서버 함수(`src/server/actions.ts`)를 부른다 |
| `src/server/` | DB(`db/`), 서버 함수(`actions.ts`), 로그인 자리(`auth.ts`), 사진 저장(`storage.ts`) |
| `drizzle/` | DB 표 SQL (앱 시작 시 자동 적용) |
| `src/styles/` | 시안 CSS 그대로 |
| `reference/prototype-dist/` | 원본 HTML 시안 소스 (옮길 때 참고용) |
