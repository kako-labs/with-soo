// Circle 라운지(구독자 전용 대화방)의 예시 대화 — 가상의 팬, 지어낸 말.
// DB에 쌓인 실제 메시지와 시간순으로 섞여 보인다 (src/server/actions.ts loadChannel).
// 11/25 사용자: "커뮤니티 기능은 유료구독한 사람들만" → "나눠놓지 말고 그냥 한 채팅방으로"
import type { CommunityPost } from "@/lib/types";

export interface Channel {
  id: string;
  name: string;
  topic: string;
  /** SOO가 정해 맨 위에 고정한 이야깃거리 (Substack Chat처럼 크리에이터가 주제를 연다) */
  prompt: string;
}

/** 라운지는 방 하나 */
export const lounge: Channel = {
  id: "lounge",
  name: "The lounge",
  topic: "Soo’s Circle, all in one room",
  prompt: "What was one small, good thing about your week?",
};

export const channels: Channel[] = [lounge];

/** 지금 들어와 있는 사람 (예시) */
export const sampleMembers: { name: string; initial: string; color: CommunityPost["color"]; online: boolean }[] = [
  { name: "Maya", initial: "M", color: "pink", online: true },
  { name: "Anna", initial: "A", color: "olive", online: true },
  { name: "Grace", initial: "G", color: "pink", online: true },
  { name: "Kim", initial: "K", color: "lilac", online: true },
  { name: "Rosa", initial: "R", color: "sage", online: false },
  { name: "Hana", initial: "H", color: "lilac", online: false },
  { name: "Denise", initial: "D", color: "sage", online: false },
  { name: "Claire", initial: "C", color: "lilac", online: false },
];
