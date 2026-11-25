// 참여 지도(My December)의 가상 데이터 — 시안 map.js 그대로.
// 모든 활동·참여자 글·크리에이터 답장은 지어낸 예시다 (Olivia의 가상 12월).

export type MapCategory = "kitchen" | "outside" | "self";

export interface MapEvent {
  day: number;
  /** 지도 점의 고유 키 (없으면 이야기id-날짜) */
  key?: string;
  /** 점 위 짧은 이름 (없으면 mapCaptions) */
  caption?: string;
  type?: "reply";
  title?: string;
  note: string;
  image?: string | null;
}

export interface MapStory {
  id: string;
  category: MapCategory;
  title: string;
  x: number;
  y: number;
  cover: string;
  subtitle: string;
  opened: number;
  events: MapEvent[];
}

export const mapStories: MapStory[] = [
  {
    id: "chicken", category: "kitchen", title: "Korean-style chicken", x: 80, y: 116, cover: "/assets/chicken.jpg",
    subtitle: "One recipe. Three little beginnings.", opened: 1,
    events: [
      { day: 3, title: "A slightly chaotic first try", note: "The sauce was everywhere. Dinner was still delicious.", image: "/assets/chicken.jpg" },
      { day: 5, type: "reply", note: "You made it your own. That little bit of courage is my favorite ingredient." },
      { day: 12, title: "A little less sauce. A little more confidence.", note: "Tried a smaller batch and took my time. I actually sat down to enjoy it.", image: "/assets/fans/comfort-19842782.jpg" },
      { day: 23, title: "This time, I made enough for two.", note: "My sister came over. I taught her the recipe I was afraid to try.", image: "/assets/fans/comfort-20089296.jpg" },
    ],
  },
  {
    id: "rice", category: "kitchen", title: "My comfort bowl", x: 91, y: 365, cover: "/assets/rice-1.jpg",
    subtitle: "Leftovers became a little ritual.", opened: 8,
    events: [
      { day: 10, title: "Dinner from what I already had", note: "No perfect ingredients. Just a warm bowl at the end of a long day.", image: "/assets/rice-1.jpg" },
      { day: 13, type: "reply", note: "Making a little space for yourself counts. I’m happy you pulled up a chair." },
      { day: 19, title: "Found my favorite little variation", note: "Added extra vegetables and an egg. This one feels like mine.", image: "/assets/noodles.jpg" },
    ],
  },
  {
    id: "walk", category: "outside", title: "A walk with no rush", x: 620, y: 50, cover: "/assets/walk.jpg",
    subtitle: "Same path. A different way of noticing.", opened: 1,
    events: [
      { day: 4, title: "Ten minutes, just for me", note: "I left the headphones at home and noticed the trees on my own street.", image: "/assets/walk.jpg" },
      { day: 6, type: "reply", note: "You don’t have to go far to give yourself a new beginning." },
      { day: 17, title: "I took the long way home", note: "Same neighborhood. A quieter mind. I want to remember that feeling.", image: "/assets/fans/walk-18548002.jpg" },
    ],
  },
  {
    id: "table", category: "kitchen", title: "A table for myself", x: 280, y: 37, cover: "/assets/table.jpg",
    subtitle: "An ordinary dinner, made a little special.", opened: 15,
    events: [
      { day: 16, title: "I used the nice plate", note: "Usually I save it for company. Tonight, I was the company.", image: "/assets/table.jpg" },
    ],
  },
  {
    id: "note", category: "self", title: "A note to my future self", x: 668, y: 365, cover: "/assets/meal-1.jpg",
    subtitle: "A few kind words I wanted to keep.", opened: 8,
    events: [
      { day: 11, title: "You can begin before you feel ready.", note: "Wrote one sentence on the back of an envelope. It was enough.", image: null },
    ],
  },
  {
    id: "morning", category: "self", title: "A slower morning", x: 428, y: 460, cover: "/assets/meal-2.jpg",
    subtitle: "Making room before the day gets busy.", opened: 22,
    events: [
      { day: 20, title: "Breakfast before my phone", note: "A bowl, a cup of tea, and a few quiet minutes before the world came in.", image: "/assets/meal-2.jpg" },
    ],
  },
];

export const mapCategoryMeta: Record<MapCategory, { name: string; color: string; y: number }> = {
  kitchen: { name: "In the kitchen", color: "#b67a31", y: 215 },
  outside: { name: "A little outside", color: "#3f8a76", y: 440 },
  self: { name: "Time for me", color: "#8761b1", y: 550 },
};

/** 이야기마다 지도에서 놓이는 줄(y) */
export const mapRows: Record<string, number> = { chicken: 110, rice: 230, table: 330, walk: 440, note: 550, morning: 550 };

/** 사진 점 위에 짧게 보이는 이름 (시도 순서대로) */
export const mapCaptions: Record<string, string[]> = {
  chicken: ["Korean chicken", "Made it my way", "Dinner for two"],
  rice: ["A comfort bowl", "My own little twist"],
  walk: ["A walk, just for me", "The long way home"],
  table: ["A table for myself"],
  note: ["A note to future me"],
  morning: ["A slower morning"],
};
