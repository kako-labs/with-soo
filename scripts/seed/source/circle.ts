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
