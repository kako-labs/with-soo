// Normalized sample content for the seed migration (spec §6-3).
// Reads the old mock modules once and turns them into consistent rows:
// one persona per name, every photo is an attempt, Studio requests and notes
// come from the same attempts the wall and Today show.
import { challenges as mockChallenges } from "../../src/lib/mock/challenges";
import { posts, studioSamples } from "../../src/lib/mock/community";
import { sampleMessages } from "../../src/lib/mock/chat";
import { voteOptions } from "../../src/lib/mock/circle";
import { wallPosts } from "../../src/lib/mock/wall";

/** Minutes before the migration runs; rendered as `now() - interval`. */
export type Ago = number;

export interface SeedUser { id: string; kind: "persona" | "template"; role: "fan" | "creator"; name: string; color: string; place: string }
export interface SeedSubscription { id: string; userId: string }
export interface SeedChallenge {
  id: string; title: string; short: string; categoryLabel: string; cover: string; image: string; timeLabel: string;
  description: string; tinyLabel: string; tinyText: string; fullLabel: string; fullText: string;
  ingredients: { name: string; link?: string }[]; steps: string[]; position: number;
}
export interface SeedAttempt {
  id: string; userId: string; challengeId: string; parentId: string | null; title: string; note: string; headline?: string; twist?: string;
  visibility: "private" | "community"; youtubeConsent: boolean; sentToCreator: boolean; imageUrl: string; imageRatio?: number;
  place: string; seedLikeCount: number; ago: Ago;
}
export interface SeedReaction { id: string; attemptId: string; text: string; ago: Ago }
export interface SeedMessage { id: string; userId: string; text: string; attemptId: string | null; seedHeartCount: number; ago: Ago }
export interface SeedData {
  users: SeedUser[]; subscriptions: SeedSubscription[]; challenges: SeedChallenge[]; attempts: SeedAttempt[];
  reactions: SeedReaction[]; messages: SeedMessage[];
  poll: { id: string; question: string; options: { id: string; label: string; image: string; position: number }[] };
  plan: { id: string; name: string; priceCents: number; currency: string; interval: string };
}

export const CREATOR_ID = "soo-sample";
const DAY = 24 * 60;
const PRESET_NOTES = [
  "This made my whole morning. Keep going, slowly.",
  "I can tell you did this for you. That is the point.",
  "Look at that light. You noticed something real.",
  "Your second try looks so much calmer. I love it.",
];

const personaId = (name: string) => "p-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function buildSeed(): SeedData {
  const users = new Map<string, SeedUser>();
  const addPersona = (name: string, color: string, place: string) => {
    const id = personaId(name);
    if (!users.has(id)) users.set(id, { id, kind: "persona", role: "fan", name, color, place });
    return id;
  };
  users.set(CREATOR_ID, { id: CREATOR_ID, kind: "persona", role: "creator", name: "Soo", color: "lilac", place: "" });

  const challenges: SeedChallenge[] = Object.values(mockChallenges).map((c, position) => ({
    id: c.id, title: c.title, short: c.short, categoryLabel: c.categoryLabel, cover: c.cover, image: c.image,
    timeLabel: c.time, description: c.description, tinyLabel: c.tiny, tinyText: c.tinyText, fullLabel: c.full,
    fullText: c.fullText, ingredients: c.ingredients, steps: c.steps, position,
  }));
  const shortOf = (challengeId: string) => mockChallenges[challengeId]?.short ?? challengeId;

  const attempts: SeedAttempt[] = [];
  const reactions: SeedReaction[] = [];
  const note = (attemptId: string, text: string, ago: Ago) => reactions.push({ id: "r-" + attemptId, attemptId, text, ago });

  // Wall photos: one persona per name (first seed decides color and city).
  for (const w of wallPosts) {
    const userId = addPersona(w.name, w.color, w.place);
    attempts.push({
      id: w.id, userId, challengeId: w.challenge, parentId: null, title: shortOf(w.challenge), note: w.note, headline: w.note,
      visibility: "community", youtubeConsent: false, sentToCreator: false, imageUrl: w.image, imageRatio: w.ratio,
      place: w.place, seedLikeCount: w.likes, ago: (w.daysAgo ?? 0) * DAY + 60,
    });
  }
  // Studio requests from the wall: newest photo of each (persona, challenge) group, as the old Inbox samples did.
  const groups = new Map<string, SeedAttempt[]>();
  for (const a of attempts) groups.set(`${a.userId}/${a.challengeId}`, [...(groups.get(`${a.userId}/${a.challengeId}`) ?? []), a]);
  let index = 0;
  let sent = 0;
  for (const list of groups.values()) {
    const sorted = [...list].sort((a, b) => a.ago - b.ago);
    index++;
    if (index % 3 === 2 || sent >= 30) continue;
    const latest = sorted[0];
    latest.sentToCreator = true;
    latest.youtubeConsent = index % 2 === 0;
    if (sorted[1]) latest.parentId = sorted[1].id;
    sent++;
    const wall = wallPosts.find((w) => w.id === latest.id);
    if (wall?.soo || latest.ago >= 8 * DAY) note(latest.id, PRESET_NOTES[index % PRESET_NOTES.length], Math.max(latest.ago - 6 * 60, 30));
  }
  // Remaining wall photos Soo noted publicly.
  for (const w of wallPosts) {
    const a = attempts.find((x) => x.id === w.id)!;
    if (w.soo && !reactions.some((r) => r.attemptId === a.id)) {
      a.sentToCreator = true;
      note(a.id, PRESET_NOTES[attempts.indexOf(a) % PRESET_NOTES.length], Math.max(a.ago - 6 * 60, 30));
    }
  }

  // Today examples.
  for (const p of posts) {
    const userId = addPersona(p.name, p.color, p.place);
    attempts.push({
      id: p.id, userId, challengeId: p.challenge, parentId: null, title: shortOf(p.challenge), note: p.note, headline: p.title, twist: p.twist,
      visibility: "community", youtubeConsent: false, sentToCreator: !!p.sooPick, imageUrl: p.image, place: p.place,
      seedLikeCount: p.likes, ago: (p.daysAgo ?? 0) * DAY + 90,
    });
    if (p.sooPick) note(p.id, p.sooPick, (p.daysAgo ?? 0) * DAY + 30);
  }

  // Studio originals that were sent to Soo (Helen came back; Elaine shared privately).
  for (const s of studioSamples.filter((x) => x.request)) {
    const userId = addPersona(s.author, s.id === "elaine" ? "pink" : "sage", "");
    const id = "st-" + s.id;
    const daysAgo = s.id === "helen" ? 0 : 1;
    let parentId: string | null = null;
    if (s.firstImage) {
      parentId = id + "-first";
      attempts.push({
        id: parentId, userId, challengeId: "comfort", parentId: null, title: shortOf("comfort"), note: s.firstNote ?? "",
        visibility: s.visibility, youtubeConsent: s.yt, sentToCreator: false, imageUrl: s.firstImage, place: "",
        seedLikeCount: 0, ago: (daysAgo + 7) * DAY,
      });
    }
    attempts.push({
      id, userId, challengeId: "comfort", parentId, title: shortOf("comfort"), note: s.note, visibility: s.visibility,
      youtubeConsent: s.yt, sentToCreator: true, imageUrl: s.image, place: "", seedLikeCount: 0, ago: daysAgo * DAY + 120,
    });
  }

  // Lounge: photos attach to the author's own attempt with that image (created privately if missing).
  const messages: SeedMessage[] = [];
  for (const m of sampleMessages) {
    const userId = m.soo ? CREATOR_ID : addPersona(m.author, m.color, "");
    let attemptId: string | null = null;
    if (m.image) {
      const own = attempts.find((a) => a.userId === userId && a.imageUrl === m.image);
      if (own) attemptId = own.id;
      else {
        attemptId = "msg-photo-" + m.id;
        attempts.push({
          id: attemptId, userId, challengeId: m.tag ?? "comfort", parentId: null, title: shortOf(m.tag ?? "comfort"),
          note: "", visibility: "private", youtubeConsent: false, sentToCreator: false, imageUrl: m.image, place: "",
          seedLikeCount: 0, ago: m.ago + 5,
        });
      }
    }
    messages.push({ id: "msg-" + m.id, userId, text: m.text, attemptId, seedHeartCount: m.hearts ?? 0, ago: m.ago });
  }

  // Demo template (cloned into every visitor's sandbox; never shown itself).
  users.set("olivia", { id: "olivia", kind: "template", role: "fan", name: "Olivia", color: "olive", place: "" });
  const at = (days: number, hour: number) => days * DAY + (24 - hour) * 60;
  attempts.push(
    { id: "olivia-bowl-1", userId: "olivia", challengeId: "comfort", parentId: null, title: shortOf("comfort"),
      note: "No kimchi in the fridge, so last night’s chicken went in. Messy, but I ate at the table for once.",
      visibility: "community", youtubeConsent: false, sentToCreator: true, imageUrl: "/assets/chicken.jpg", place: "", seedLikeCount: 0, ago: at(9, 19) },
    { id: "olivia-walk-1", userId: "olivia", challengeId: "walk", parentId: null, title: shortOf("walk"),
      note: "Ten minutes around the block before work. Left the headphones on the hook.",
      visibility: "private", youtubeConsent: false, sentToCreator: false, imageUrl: "/assets/fans/walk-17086076.jpg", place: "", seedLikeCount: 0, ago: at(6, 8) },
    { id: "olivia-bowl-2", userId: "olivia", challengeId: "comfort", parentId: "olivia-bowl-1", title: shortOf("comfort"),
      note: "Tried again, lighter this time: spinach, pomegranate, a little sesame. Not fried rice anymore, but very me.",
      visibility: "community", youtubeConsent: false, sentToCreator: true, imageUrl: "/assets/meal-3.jpg", place: "", seedLikeCount: 0, ago: at(3, 13) },
    { id: "olivia-note-1", userId: "olivia", challengeId: "note", parentId: null, title: shortOf("note"),
      note: "“Slow is still moving.” Wrote it on a sticky note and put it on my mirror.",
      visibility: "private", youtubeConsent: false, sentToCreator: false, imageUrl: "/assets/fans/note-10997642.jpg", place: "", seedLikeCount: 0, ago: at(1, 22) },
  );
  note("olivia-bowl-1", "Leftover chicken is a real comfort-bowl move. And eating at the table? That’s the part I love most.", at(8, 11));
  messages.push({
    id: "olivia-msg-1", userId: "olivia", attemptId: "olivia-bowl-2", seedHeartCount: 0, ago: 25,
    text: "Went the other way: spinach, pomegranate, a little sesame. Not fried rice anymore, but I loved it.",
  });

  // Circle members: every sender and lounge author, plus two of every three other personas.
  const mustJoin = new Set([...attempts.filter((a) => a.sentToCreator).map((a) => a.userId), ...messages.map((m) => m.userId)]);
  const subscriptions: SeedSubscription[] = [];
  [...users.values()].filter((u) => u.role === "fan").forEach((u, i) => {
    if (mustJoin.has(u.id) || u.kind === "template" || i % 3 !== 2) subscriptions.push({ id: "sub-" + u.id, userId: u.id });
  });

  return {
    users: [...users.values()], subscriptions, challenges, attempts, reactions, messages,
    poll: {
      id: "next-1", question: "What should we do next?",
      options: voteOptions.map((o, position) => ({ id: o.id, label: o.title, image: o.image, position })),
    },
    plan: { id: "circle-monthly", name: "Circle", priceCents: 399, currency: "usd", interval: "month" },
  };
}
