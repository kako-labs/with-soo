import type { Challenge, ChallengeId, ParticipationPath, PathKind } from "@/lib/types";

// 시안(app.js)의 도전 3개를 그대로 옮김. 생활 전반: 식사 · 움직이기 · 나를 위한 시간.
export const challenges: Record<ChallengeId, Challenge> = {
  comfort: {
    id: "comfort",
    title: "A little comfort. Made together.",
    short: "Your kind of comfort bowl",
    categoryLabel: "In the kitchen",
    category: "kitchen",
    image: "/assets/soo-cooking.jpg",
    cover: "/assets/rice-1.jpg",
    time: "20 minutes",
    description:
      "Today, Soo is making kimchi fried rice. Make a bowl your way, pull up a chair, and share a little of your day.",
    tiny: "Make one little bowl",
    tinyText: "Use what you have. A simple rice bowl is a lovely start.",
    full: "Cook along with Soo",
    fullText: "Try kimchi fried rice and give it your own finishing touch.",
    ingredients: [
      "Cooked rice",
      "Kimchi or your favorite vegetables",
      "A little cooking oil",
      "Soy sauce, to taste",
      "Sesame seeds, optional",
      "Your favorite topping",
    ],
    steps: [
      "Get your ingredients ready. Leftover cooked rice works nicely.",
      "Cook your chopped vegetables or kimchi in a little oil, then add the rice.",
      "Season to your taste, add your finishing touch, and tell us how it went.",
    ],
  },
  walk: {
    id: "walk",
    title: "A little fresh air. Just for you.",
    short: "A walk with no rush",
    categoryLabel: "Move a little",
    category: "outside",
    image: "/assets/walk.jpg",
    cover: "/assets/walk.jpg",
    time: "Your own pace",
    description:
      "Step outside, leave the rush behind, and notice one small thing that makes you smile. Your version is enough.",
    tiny: "A moment by the door",
    tinyText: "Step outside or pause by a window. Notice something new.",
    full: "Take a little walk",
    fullText: "Choose a comfortable route and share one thing you noticed.",
    ingredients: ["A comfortable place", "A little time for yourself", "Something you notice"],
    steps: [
      "Choose a place and a pace that feel right for you.",
      "Notice a sound, a color, or something you usually walk past.",
      "Share a photo or a few words about your little moment.",
    ],
  },
  note: {
    id: "note",
    title: "A little kindness. Starting with you.",
    short: "A note to your future self",
    categoryLabel: "A moment for you",
    category: "self",
    image: "/assets/table.jpg",
    cover: "/assets/table.jpg",
    time: "5 minutes",
    description:
      "Take a quiet moment to write something kind to yourself. It does not need to be profound. It just needs to be yours.",
    tiny: "One kind sentence",
    tinyText: "Write one thing you want your future self to remember.",
    full: "A little letter",
    fullText: "Tell your future self what you are proud of, and what comes next.",
    ingredients: ["Paper or your favorite notes app", "A quiet little moment"],
    steps: [
      "Think of one small thing you did for yourself recently.",
      "Write to yourself as you would to someone you care about.",
      "Keep it private, or share a small part of it with the table.",
    ],
  },
};

export const challengeList = Object.values(challenges);

export function getChallenge(id: ChallengeId): Challenge {
  return challenges[id] ?? challenges.comfort;
}

// 시안(experience.js)의 참여 방법 3가지 — 지금은 comfort 도전 기준 문구.
export const participationPaths: Record<PathKind, ParticipationPath> = {
  soo: {
    name: "Cook along with Soo",
    tag: "THE ORIGINAL WAY",
    time: "About 20 minutes",
    image: "/assets/rice-1.jpg",
    text: "Try the kimchi fried rice idea, with your own finishing touch.",
    prep: ["Cooked rice", "Kimchi", "Oil and seasoning", "A topping you love"],
    steps: [
      "Get your ingredients ready. Chop the kimchi.",
      "Cook the kimchi in a little oil, then add your rice.",
      "Season to your taste and share the little story behind your bowl.",
    ],
  },
  pantry: {
    name: "Use what you have",
    tag: "YOUR CUPBOARD COUNTS",
    time: "About 15 minutes",
    image: "/assets/noodles.jpg",
    text: "No kimchi? A vegetable rice or noodle bowl belongs here, too.",
    prep: ["Rice or noodles", "Vegetables you already have", "Oil and your usual seasoning"],
    steps: [
      "Choose a few ingredients you already enjoy.",
      "Cook your vegetables, then add rice or noodles.",
      "Tell us what you changed. Your version is part of this challenge.",
    ],
  },
  little: {
    name: "Make a small start",
    tag: "A LITTLE IS ENOUGH",
    time: "About 5–10 minutes",
    image: "/assets/meal-2.jpg",
    text: "Make a simple bowl from prepared ingredients. Take a seat and enjoy it.",
    prep: ["A ready-to-eat base", "One easy topping", "A few minutes to sit down"],
    steps: [
      "Choose a base and topping that are ready to eat, or heat them as needed.",
      "Put together one small bowl. It does not need to look perfect.",
      "Make a little room to enjoy it. A photo and a sentence are enough.",
    ],
  },
};
