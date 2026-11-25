import type { CommunityPost, StudioRecord } from "@/lib/types";
import { wallPosts } from "./wall";

// 시안(app.js)의 팬 결과 6개 — 가상의 팬, 참고 사진.
export const posts: CommunityPost[] = [
  { challenge: "comfort", id: "maya", daysAgo: 0, twist: "First time cooking it", sooPick: "The kitchen survived, and so did you. I love this.", name: "Maya", initial: "M", color: "pink", image: "/assets/rice-2.jpg", title: "My first try. The kitchen survived!", kind: "first", label: "My first try", duration: "0:28", likes: 18, place: "Brooklyn, NY", note: "I kept putting this off because I thought it had to look perfect. It didn’t. I made dinner for myself, and that was the best part." },
  { challenge: "comfort", id: "denise", daysAgo: 1, twist: "Extra crunch on top", name: "Denise", initial: "D", color: "sage", image: "/assets/rice-1.jpg", title: "A little extra crunch. A lot of love.", kind: "own", label: "Made it mine", duration: "0:34", likes: 24, place: "Austin, TX", note: "Used the vegetables already in my fridge and added a little more crunch. My version of a comfort bowl." },
  { challenge: "comfort", id: "claire", daysAgo: 2, twist: "Noodles instead of rice", name: "Claire", initial: "C", color: "lilac", image: "/assets/noodles.jpg", title: "Different noodles, same little joy.", kind: "own", label: "Made it mine", duration: "0:21", likes: 12, place: "Portland, OR", note: "No rice in the cupboard, so I made a noodle bowl. The point was to make a little time for myself. This counted." },
  { challenge: "comfort", id: "anna", daysAgo: 4, twist: "A smaller, simpler bowl", name: "Anna", initial: "A", color: "olive", image: "/assets/meal-2.jpg", title: "Tried again. This time, just for me.", kind: "again", label: "Tried again", duration: "0:42", likes: 31, place: "Seattle, WA", note: "My first attempt was a little chaotic. I came back, made something simpler, and actually sat down to enjoy it." },
  { challenge: "comfort", id: "sarah", daysAgo: 5, twist: "Lunch, not dinner", name: "Sarah", initial: "S", color: "pink", image: "/assets/meal-1.jpg", title: "One bowl, and a very happy afternoon.", kind: "first", label: "My first try", duration: "0:19", likes: 9, place: "San Diego, CA", note: "A quiet lunch instead of eating over the kitchen sink. A tiny change I want to keep." },
  { challenge: "comfort", id: "june", daysAgo: 6, twist: "Made two bowls", name: "June", initial: "J", color: "sage", image: "/assets/rice-2.jpg", title: "Made a little extra for someone I love.", kind: "again", label: "Tried again", duration: "0:31", likes: 16, place: "Chicago, IL", note: "I tried again and made an extra bowl. Sharing it made the whole thing feel a little more special." },
  { challenge: "walk", id: "rosa", daysAgo: 1, name: "Rosa", initial: "R", color: "sage", image: "/assets/walk.jpg", title: "Ten quiet minutes under the trees.", kind: "first", label: "My first try", duration: "", likes: 14, place: "Denver, CO", note: "Left my phone in my pocket and just listened. I forgot how loud the birds are in the morning." },
  { challenge: "walk", id: "kim", daysAgo: 3, name: "Kim", initial: "K", color: "lilac", image: "/assets/walk.jpg", title: "Took the long way home.", kind: "again", label: "Tried again", duration: "", likes: 11, place: "Atlanta, GA", note: "Second walk this week. Same street, but I noticed the little garden on the corner for the first time." },
  { challenge: "note", id: "grace", daysAgo: 2, name: "Grace", initial: "G", color: "pink", image: "/assets/table.jpg", title: "One kind sentence, on the back of an envelope.", kind: "first", label: "My first try", duration: "", likes: 20, place: "Boston, MA", note: "“You can begin before you feel ready.” I stuck it on the fridge." },
];

/** Today 콜라주용 예시 숫자 — 오늘 이 도전을 함께한 사람 수 (실서비스에서는 DB 집계) */
export const sampleJoinedToday: Record<string, number> = { comfort: 128, walk: 64, note: 41 };

export function getPost(id: string): CommunityPost | undefined {
  return posts.find((p) => p.id === id) ?? wallPosts.find((p) => p.id === id);
}

// 시안(experience.js)의 Studio용 가상 팬 기록 4개.
export const studioSamples: StudioRecord[] = [
  { id: "helen", author: "Helen", title: "I came back, and made it mine.", image: "/assets/noodles.jpg", firstImage: "/assets/rice-1.jpg", note: "I used noodles this time. Same little moment for myself, a version that feels like mine.", firstNote: "I finally made dinner from what I already had.", firstDay: "Dec 10", day: "Dec 19", yt: true, visibility: "community", request: true, changed: true },
  { id: "maya", author: "Maya", title: "The kitchen survived. And I tried again.", image: "/assets/rice-2.jpg", firstImage: "/assets/rice-1.jpg", note: "A smaller batch, a little more confidence. I made enough for my sister, too.", firstNote: "I was afraid it had to look perfect.", firstDay: "Dec 3", day: "Dec 12", yt: true, visibility: "community", request: false, changed: true },
  { id: "denise", author: "Denise", title: "A little extra crunch.", image: "/assets/rice-1.jpg", note: "Used the vegetables already in my fridge.", day: "Dec 14", yt: false, visibility: "community", request: false, changed: false },
  { id: "elaine", author: "Elaine", title: "My quiet little first try.", image: "/assets/meal-2.jpg", note: "I wanted to share this just with Soo. I am not ready to make it public.", day: "Dec 15", yt: false, visibility: "private", request: true, changed: false },
];

/** 데모 사용자 */
export const demoFan = { name: "Olivia", initial: "O", color: "olive" as const };
