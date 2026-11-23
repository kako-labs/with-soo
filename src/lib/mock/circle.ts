// 시안 app.js의 Circle 관련 고정 데이터 (투표 선택지, 월간 테이블 샘플 일정).

export interface VoteOption {
  id: string;
  image: string;
  title: string;
}

/** voteCard()의 두 선택지 */
export const voteOptions: VoteOption[] = [
  { id: "walk", image: "/assets/walk.jpg", title: "A walk with no rush" },
  { id: "note", image: "/assets/table.jpg", title: "A note to my future self" },
];

/** downloadCalendar()가 만드는 .ics — 시안과 같은 내용 */
export const sampleTableIcs =
  "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:with-soo-concept-table-preview\r\nDTSTART:20261129T180000Z\r\nDTEND:20261129T184500Z\r\nSUMMARY:with soo - sample monthly table (concept only)\r\nDESCRIPTION:An illustrative event from an independent prototype. No real appearance is scheduled.\r\nEND:VEVENT\r\nEND:VCALENDAR";

export const sampleTableIcsName = "with-soo-sample-table.ics";
