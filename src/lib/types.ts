// 앱 전체에서 쓰는 데이터 모양. 지금은 mock(src/lib/mock)에서 채우고,
// 나중에 DB로 바꿀 때도 화면은 이 타입만 보면 된다.

export type ChallengeId = string;

/** 분야 — 생활 전반: 식사 / 움직이기 / 나를 위한 시간 */
export type Category = "kitchen" | "outside" | "self";

export interface Ingredient {
  name: string;
  /** 제휴 링크 (협찬·파트너스). 없으면 링크 없이 표시 */
  link?: string;
}

export interface Challenge {
  id: ChallengeId;
  title: string;
  short: string;
  /** 화면에 보이는 분야 이름 (예: "In the kitchen") */
  categoryLabel: string;
  category: Category;
  image: string;
  cover: string;
  time: string;
  description: string;
  tiny: string;
  tinyText: string;
  full: string;
  fullText: string;
  /** 준비물. link가 있으면 제휴(쇼핑) 링크 */
  ingredients: Ingredient[];
  steps: string[];
}

/** 참여 방법 세 가지: SOO처럼 / 집에 있는 것으로 / 작게 시작 */
export type PathKind = "soo" | "pantry" | "little";

/** 팬 결과 종류 — first: 첫 시도, own: 나만의 변형, again: 재도전 */
export type PostKind = "first" | "own" | "again";

export interface CommunityPost {
  id: string;
  /** 어느 도전에 올린 것인지 */
  challenge: ChallengeId;
  name: string;
  initial: string;
  color: "pink" | "sage" | "lilac" | "olive";
  image: string;
  title: string;
  kind: PostKind;
  label: string;
  duration: string;
  likes: number;
  place: string;
  note: string;
}

/** 공개 범위 — private: 나와 SOO만, community: 앱에 공개 */
export type Visibility = "private" | "community";

/** 팬이 올린 내 참여 기록 (지금은 브라우저에 저장) */
export interface Submission {
  id: string;
  challenge: ChallengeId;
  title: string;
  note: string;
  privacy: Visibility;
  youtube: boolean;
  request: boolean;
  image: string;
  filename: string;
  path: PathKind;
  parentId: string;
  /** 올린 시각(ms). 예전 기록에는 없을 수 있다 → submittedAt()으로 읽는다 */
  createdAt?: number;
}

/** Studio(크리에이터 화면)에서 보는 팬 기록 */
export interface StudioRecord {
  id: string;
  author: string;
  title: string;
  image: string;
  firstImage?: string;
  note: string;
  firstNote?: string;
  firstDay?: string;
  day: string;
  yt: boolean;
  visibility: Visibility;
  request: boolean;
  changed: boolean;
  sourceId?: string;
}

/** 브라우저에 저장하는 미리보기 상태 (시안의 localStorage 상태와 같은 모양) */
export interface PreviewState {
  circle: boolean;
  likes: string[];
  saved: ChallengeId[];
  vote: string;
  submissions: Submission[];
  journal: string;
  creatorReplies: Record<string, string>;
  reviewDraft: string[];
  reviewSelection: string[];
}
