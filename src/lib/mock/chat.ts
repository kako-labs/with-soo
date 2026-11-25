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

export interface SampleMessage {
  id: string;
  author: string;
  initial: string;
  color: CommunityPost["color"];
  /** 몇 분 전 */
  ago: number;
  text: string;
  image?: string;
  /** 사진이 어느 도전인지 (말풍선 위 작은 표시) */
  tag?: string;
  /** SOO가 쓴 글 */
  soo?: boolean;
  /** 받은 하트 수 (예시) */
  hearts?: number;
}

export const sampleMessages: SampleMessage[] = [
  { id: "s1", author: "Soo", initial: "S", color: "lilac", soo: true, ago: 1500, hearts: 41, text: "Hi, Circle. I read every photo you sent me this week, even the ones I didn’t write back to. Thank you for making the kimchi bowl yours." },
  { id: "m1", author: "Hana", initial: "H", color: "lilac", ago: 1450, text: "Hi everyone! Joined this week. Is it okay if I mostly read for now?" },
  { id: "m2", author: "Anna", initial: "A", color: "olive", ago: 1440, hearts: 3, text: "Of course. That’s how all of us started." },
  { id: "m3", author: "Rosa", initial: "R", color: "sage", ago: 1300, hearts: 6, tag: "walk", image: "/assets/walk.jpg", text: "Ten minutes, phone in my pocket. The birds are so loud in the morning." },
  { id: "m4", author: "Kim", initial: "K", color: "lilac", ago: 1290, text: "Took the long way home too. Found a tiny garden next to the bakery I’ve walked past for two years." },
  { id: "m5", author: "Maya", initial: "M", color: "pink", ago: 620, hearts: 7, tag: "comfort", image: "/assets/rice-2.jpg", text: "First time making the bowl. The kitchen survived." },
  { id: "m6", author: "Denise", initial: "D", color: "sage", ago: 610, hearts: 12, text: "Tip: leave the rice alone in the pan for a minute. You get the crispy bits." },
  { id: "m7", author: "Claire", initial: "C", color: "lilac", ago: 400, tag: "comfort", image: "/assets/noodles.jpg", text: "No rice at home, so noodles. Does that still count?" },
  { id: "m8", author: "Anna", initial: "A", color: "olive", ago: 395, hearts: 4, text: "It counts! The point is the little sit-down, not the rice." },
  { id: "s2", author: "Soo", initial: "S", color: "lilac", soo: true, ago: 300, hearts: 28, image: "/assets/soo-cooking-crop.jpg", text: "Tonight I’m making the bowl again with whatever is left in my fridge. No perfect ingredients. Showing you here first." },
  { id: "m9", author: "Grace", initial: "G", color: "pink", ago: 240, hearts: 6, text: "Anyone up for the walk tomorrow morning? Same time, wherever we are." },
  { id: "m10", author: "Kim", initial: "K", color: "lilac", ago: 232, text: "I’m in. 7am Eastern?" },
  { id: "m11", author: "Rosa", initial: "R", color: "sage", ago: 225, text: "7am Mountain for me, so a little after you two." },
  { id: "m12", author: "Grace", initial: "G", color: "pink", ago: 90, hearts: 11, tag: "note", text: "Wrote “You can begin before you feel ready.” on the back of an envelope." },
  { id: "m13", author: "Claire", initial: "C", color: "lilac", ago: 85, text: "Mine just says “drink water”. Still counts?" },
  { id: "m14", author: "Grace", initial: "G", color: "pink", ago: 80, text: "Absolutely counts." },
  { id: "m15", author: "Sarah", initial: "S", color: "pink", ago: 41, text: "Has anyone tried the bowl with tuna? Thinking about lunch tomorrow." },
  { id: "m16", author: "Denise", initial: "D", color: "sage", ago: 37, hearts: 5, text: "Yes! Canned tuna and a little mayo on top. So good." },
  { id: "m17", author: "Maya", initial: "M", color: "pink", ago: 12, text: "Saving that one." },
];
