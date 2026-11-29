# with soo

LOVE SOO 팬이 SOO의 일상 도전에 참여하고 사진을 남기면, SOO가 Inbox에서 답글을 보내는 웹앱입니다. Next.js App Router + TypeScript + Drizzle + **SQLite**, 사진은 로컬 폴더에 저장합니다.

설계·회의 자료는 [kako-labs/extriver-hackathon](https://github.com/kako-labs/extriver-hackathon), 운영 연결 지점은 [HANDOFF.md](HANDOFF.md)에 있습니다.

## 로컬 실행

Node.js 24에서 검증합니다. 처음 실행할 때 SQLite 표와 데모 계정·시연 기록이 만들어집니다. 별도 DB 서버는 필요 없습니다.

```bash
npm ci
cp .env.example .env.local
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다. 관리자 화면은 http://localhost:3000/studio 입니다. `.env.local`은 이미 있다면 덮어쓰지 말고 필요한 항목만 맞추세요.

Google 로그인 UI는 http://localhost:3000/login 입니다(팬 화면 상단 `Sign in`). 팀 합의에 따라 **화면만** 구현했으며, Google 인증 연결과 결제는 인프라 담당자가 이어서 합니다. 연결할 콜백과 역할 경계는 [HANDOFF.md](HANDOFF.md)에 있습니다.

```bash
npm test
npm run lint
npm run build
npm run smoke   # 임시 DB·사진 경로로 실제 서버 흐름과 재시작 검증
npm start
```

회사망의 인증서 오류가 나면 인증서 검증을 끄지 말고 `NODE_OPTIONS=--use-system-ca npm ci`를 사용하세요. SQLite 드라이버는 Node 네이티브 모듈이므로 다른 OS에서 복사한 `node_modules` 대신 그 환경에서 `npm ci`를 실행합니다.

| 설정 | 기본값 | 용도 |
|---|---|---|
| `SQLITE_PATH` | `.data/with-soo.sqlite` | SQLite DB 파일 |
| `UPLOAD_DIR` | `.data/uploads` | 업로드한 JPG·PNG·WebP 사진 |
| `DEMO_MODE` | `true` | 로그인·결제 없이 로컬 시연. `false`는 실제 인증 연결 전까지 접근 차단 |

DB와 사진은 Git에 포함하지 않습니다. 앱을 재시작해도 도전, 참여, 답글, 좋아요, 투표, Circle 상태와 라운지 하트가 남습니다. 데모 기록은 새 DB에 한 번만 넣으므로 기록을 비워도 다시 생기지 않습니다.

## 기존 PGlite 기록 옮기기

이전 앱의 `.data/pglite`가 있다면 **기존 앱을 종료하고, SQLite 앱을 처음 실행하기 전에** 다음을 실행합니다.

```bash
npm ci
npm run db:import-pglite -- .data/pglite .data/with-soo.sqlite
```

원본 PGlite를 임시 복사한 뒤 그 복사본을 읽습니다. 원본 DB와 업로드 사진은 수정하지 않습니다. 일곱 기존 테이블의 ID, 날짜, 관계, JSON 배열, 동의·공개 여부, 이미지 URL을 유지합니다. 대상 SQLite에 이미 데이터가 있으면 중단합니다.

이미 SQLite 앱을 실행해 데모 데이터가 생겼다면 새 경로로 이관한 뒤 `.env.local`의 `SQLITE_PATH`를 그 경로로 바꾸세요.

```bash
npm run db:import-pglite -- .data/pglite .data/imported.sqlite
# .env.local: SQLITE_PATH=.data/imported.sqlite
```

사진은 DB 파일 안에 들어 있지 않습니다. 예전 `UPLOAD_DIR` 폴더도 함께 보존해야 합니다. PostgreSQL 서버의 `DATABASE_URL`은 이 SQLite 로컬 런타임의 설정으로 사용하지 않습니다.

## 앱에서 확인할 흐름

1. `/studio/challenges`에서 사진·제목·짧은 이름·분야·이야기·준비물·순서를 입력하고 공개합니다. 임시 저장은 팬에게 보이지 않고, 예약 도전은 **Asia/Seoul 00:00**부터 참여할 수 있습니다.
2. 팬 앱 `/`에 공개한 도전이 나타납니다. 상세 화면에서 참여하고 사진과 메모를 저장합니다.
3. 공개 범위 `Just me & Soo`와 `Share with the community`, 유튜브 소개 동의, `Send to Soo`는 각각 별도 선택입니다. SOO에게 보내기는 Circle 회원만 가능하고, 횟수 제한은 없습니다.
4. `/studio/inbox`에서 도전으로 거르고 사진 카드를 넘기며 답글을 보냅니다. 팬의 알림·내 기록에서 해당 사진의 답글을 확인합니다.
5. `/together`에서 실제 공개 기록을 보고 좋아요를 누릅니다. 비공개 기록은 다른 팬의 공개 피드에 들어가지 않습니다.
6. `/me`와 `/me/map`에서 실제 저장 날짜의 모든 기록을 월별로 찾습니다. 같은 날의 재도전과 31일, 연말·연초 기록도 유지됩니다.
7. Circle 회원은 `/lounge`에서 메시지와 본인 기록 사진을 보내고 하트를 누를 수 있습니다.

두 팬으로 확인하려면 별도 브라우저 프로필에서 데모 쿠키 `withsoo_demo_user`를 `alice`, `bob`처럼 다르게 설정합니다. 소문자·숫자·하이픈 1–40자로 된 새 데모 ID는 독립된 로컬 팬으로 생성됩니다. 이 쿠키는 로컬 시연용이며 실제 인증이 아닙니다.

## 화면과 데이터

| 화면 | 동작 |
|---|---|
| Today `/` | 현재 공개 가능한 도전, 해당 도전의 오늘 참여 여부 |
| Together `/together` | 실제 공개 기록과 표시된 데모 예시, 저장되는 좋아요 |
| My story `/me`, `/me/map` | 실제 날짜·월별 참여 지도, 기록별 답글 |
| Circle `/circle` | 로컬 가입·탈퇴·투표, 결제는 연결 전 |
| Lounge `/lounge` | Circle 회원 전용 대화, 사진 첨부, 저장되는 하트 |
| Overview `/studio` | DB의 회원·사진·투표 수, 실제 사진의 최근 7일 추이 |
| Inbox `/studio/inbox` | 실제 요청과 구분된 데모 카드, 새로고침·재시도, 스와이프와 답글 |
| Challenges `/studio/challenges` | 도전 생성·수정·삭제, 공개·예약·임시 저장 |

기본 도전 세 개와 가상 팬·사진·대화는 명시된 데모 콘텐츠입니다. Overview의 실측 통계에는 비영속 데모 숫자를 더하지 않습니다. 매출과 회원 수의 과거 추이는 결제·이력 데이터가 없으므로 임의로 만들지 않습니다.

## 구조

| 위치 | 역할 |
|---|---|
| `src/app/` | 페이지, 사진 업로드·조회 API |
| `src/components/` | 팬·라운지·관리자 화면 |
| `src/lib/types.ts` | 화면과 서버가 공유하는 데이터 계약 |
| `src/lib/challenge-catalog.ts` | 달력 날짜 검증·한국 시간 공개 규칙 |
| `src/lib/preview-state.tsx` | 읽기·저장 상태, 실패·재시도와 최신 응답 관리 |
| `src/server/actions.ts`, `catalog.ts` | 사용자 확인, 도전·공개 피드·참여·답글·라운지 처리 |
| `src/server/db/` | SQLite 스키마·연결·한 번만 실행되는 데모 초기화 |
| `src/server/auth.ts`, `storage.ts` | 실제 인증·사진 저장소를 연결할 경계 |
| `drizzle/sqlite/` | 앱에 자동 적용되는 SQLite 마이그레이션 |
| `drizzle/000*.sql`, `drizzle/meta/` | 기존 PostgreSQL 이관을 위한 보관본 |
| `scripts/import-pglite.ts`, `tests/` | 기존 데이터 이관과 동작 검증 |

스키마를 수정한 뒤 `npm run db:generate`로 SQLite 마이그레이션을 만들고 생성된 SQL·메타데이터를 함께 커밋합니다. 기존 마이그레이션을 편집하거나 실제 DB를 지워 초기화하지 마세요.
