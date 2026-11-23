import { mapStories, type MapEvent, type MapStory } from "@/lib/mock/map";
import { challenges } from "@/lib/mock/challenges";
import type { PreviewState } from "@/lib/types";

// 내가 올린 기록을 지도에 얹는다.
// 지도는 아직 가상의 12월(Olivia의 예시)이라, 내 기록은 같은 도전의 줄 끝(12/25~27)에 붙인다.
// DB를 붙이면 실제 날짜로 바꾼다.
const STORY_FOR_CHALLENGE: Record<string, string> = { comfort: "rice", walk: "walk", note: "note" };
const MY_DAYS = [25, 26, 27];

export function withMySubmissions(state: PreviewState): MapStory[] {
  const stories = mapStories.map((s) => ({ ...s, events: [...s.events] }));
  // 오래된 것부터 (submissions는 최신이 앞)
  const mine = [...state.submissions].reverse().slice(-MY_DAYS.length);
  mine.forEach((sub, i) => {
    const story = stories.find((s) => s.id === STORY_FOR_CHALLENGE[sub.challenge]) ?? stories[1];
    const day = MY_DAYS[i];
    const c = challenges[sub.challenge];
    const attempt: MapEvent = {
      day,
      key: "local-" + sub.id,
      caption: "My photo",
      title: sub.note || sub.title || c?.short || "My little moment",
      note: sub.note || "Shared from this device.",
      image: sub.image || c?.cover || null,
    };
    story.events.push(attempt);
    const reply = state.creatorReplies?.["local:" + sub.id];
    if (reply) story.events.push({ day: day + 0.5, type: "reply", note: reply });
  });
  stories.forEach((s) => s.events.sort((a, b) => a.day - b.day));
  return stories;
}
