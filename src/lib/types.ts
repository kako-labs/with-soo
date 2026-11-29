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
  userId?: string;
  createdAt?: number;
  /** True only for explicitly displayed demo content. */
  sample?: boolean;
  /** Calculated by the server for the current viewer. */
  mine?: boolean;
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
  /** 각자 바꾼 점 한마디 (예: "Noodles instead") — Today 콜라주에 표시 */
  twist?: string;
  /** Photo height / width for the wall layout. */
  ratio?: number;
  /** 며칠 전에 올렸는지 (예시 값) */
  daysAgo?: number;
  /** SOO가 골라 반응한 결과면 그 한마디 */
  sooPick?: string;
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
  /** 올린 시각(ms) */
  createdAt: number;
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
  /** 같은 팬끼리 묶을 때 쓰는 키 (관리자 화면, 11/27) */
  fanId?: string;
  /** 어느 도전인지 */
  challenge?: ChallengeId;
  /** 올린 시각 (ms) — 기다린 시간·정렬 */
  createdAt?: number;
  /** 사진 세로/가로 비율 (사진 벽 배치용, 모르면 원래 크기로) */
  ratio?: number;
  sample?: boolean;
}

/** 관리자 화면 첫 화면 숫자 (DB에서 센 것) */
export interface StudioStats {
  /** 다음 도전 투표 (DB 표만) */
  votes: Record<string, number>;
  /** DB의 Circle 회원 수 */
  members: number;
  photos: number;
  photosByChallenge: Record<string, number>;
  /** Saved titles keep archived challenge metrics readable. */
  photosChallengeTitles: Record<string, string>;
  /** Seven calendar days in Asia/Seoul, oldest first. */
  dailyPhotos: { date: string; count: number }[];
  /** Demo studio only: sample monthly history, labelled "Sample" on screen. */
  sample?: { months: string[]; members: number[]; revenue: number[] };
}

/** 지금 사용자의 화면 상태 (서버 DB에서 읽음: src/server/actions.ts loadState) */
export interface PreviewState {
  challenges: Challenge[];
  /** Public posts only; likes already include this viewer's saved like. */
  community: CommunityPost[];
  circle: boolean;
  likes: string[];
  vote: string;
  /** The open "what next" poll, or null when none is open. */
  poll: Poll | null;
  /** Who is using the app (null before the first load). */
  viewer: { name: string; kind: "real" | "guest"; role: "fan" | "creator" } | null;
  submissions: Submission[];
  /** SOO 반응. 키는 "local:<내 기록 id>" 또는 가상 팬 기록 id */
  creatorReplies: Record<string, string>;
}

/** Circle 라운지 메시지 (화면용) */
export interface ChatMessage {
  id: string;
  author: string;
  initial: string;
  color: "pink" | "sage" | "lilac" | "olive";
  /** 내가 쓴 것 */
  mine: boolean;
  /** Circle 회원 */
  circle: boolean;
  text: string;
  image: string;
  /** SOO가 쓴 글 */
  soo?: boolean;
  /** 받은 하트 수 */
  hearts?: number;
  hearted?: boolean;
  sample?: boolean;
  /** 사진이 어느 도전인지 */
  tag?: string;
  /** 쓴 시각(ms) */
  createdAt: number;
}

/** 관리자 화면에서 만드는 도전의 상태 (11/27) */
export type ChallengeStatus = "draft" | "scheduled" | "live";

/** 관리자 화면 도전 목록·편집기에서 쓰는 모양 */
export interface StudioChallenge {
  id: string;
  title: string;
  short: string;
  /** 분야 이름 — 추천에서 고르거나 SOO가 직접 적는다 (11/27 사용자: “where it happens도 더 많을 수도 있잖아”) */
  category: string;
  cover: string;
  time: string;
  description: string;
  /** 작게 시작하는 방법 한 줄 */
  tiny: string;
  /** SOO처럼 하는 방법 한 줄 */
  full: string;
  ingredients: Ingredient[];
  steps: string[];
  status: ChallengeStatus;
  /** 시작일 YYYY-MM-DD */
  startsOn: string;
  /** 처음부터 있던 도전(mock) — 편집하지 않는다 */
  builtIn?: boolean;
  updatedAt: number;
}

export interface PollOption {
  id: string;
  label: string;
  image: string;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
}
