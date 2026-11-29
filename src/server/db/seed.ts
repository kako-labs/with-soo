import * as schema from "./schema";
import type { Db } from "./sqlite";

export function seedDemoData(db: Db) {
  db.transaction((tx) => {
    const initialized = tx.insert(schema.demoSeed).values({ id: 1 }).onConflictDoNothing().returning().get();
    if (!initialized) return;

    // A database imported from PGlite already has data.
    if (tx.select({ id: schema.users.id }).from(schema.users).limit(1).get()) return;
    if (tx.select({ id: schema.studioChallenges.id }).from(schema.studioChallenges).limit(1).get()) return;

    // 데모 사용자: 팬 Olivia, 크리에이터 Soo (로그인이 붙어도 심사용 데모 계정으로 남긴다)
    tx
      .insert(schema.users)
      .values([
        { id: "olivia", name: "Olivia", role: "fan", circle: true },
        { id: "soo", name: "Soo", role: "creator" },
      ])
      .run();

    const ago = (days: number, hour: number) => {
      const d = new Date();
      d.setDate(d.getDate() - days);
      d.setHours(hour, 20, 0, 0);
      return d;
    };
    tx.insert(schema.attempts).values([
      {
        id: "olivia-bowl-1", userId: "olivia", challengeId: "comfort", title: "Your kind of comfort bowl",
        note: "No kimchi in the fridge, so last night’s chicken went in. Messy, but I ate at the table for once.",
        visibility: "community", request: true, imageUrl: "/assets/chicken.jpg", createdAt: ago(9, 19),
      },
      {
        id: "olivia-walk-1", userId: "olivia", challengeId: "walk", title: "A walk with no rush",
        note: "Ten minutes around the block before work. Left the headphones on the hook.",
        visibility: "private", imageUrl: "/assets/fans/walk-17086076.jpg", createdAt: ago(6, 8),
      },
      {
        id: "olivia-bowl-2", userId: "olivia", challengeId: "comfort", title: "Your kind of comfort bowl", parentId: "olivia-bowl-1",
        note: "Tried again, lighter this time: spinach, pomegranate, a little sesame. Not fried rice anymore, but very me.",
        visibility: "community", request: true, imageUrl: "/assets/meal-3.jpg", createdAt: ago(3, 13),
      },
      {
        id: "olivia-note-1", userId: "olivia", challengeId: "note", title: "A note to your future self",
        note: "“Slow is still moving.” Wrote it on a sticky note and put it on my mirror.",
        visibility: "private", imageUrl: "/assets/fans/note-10997642.jpg", createdAt: ago(1, 22),
      },
    ]).run();
    tx.insert(schema.messages).values({
      id: "olivia-msg-1", challengeId: "lounge", userId: "olivia", imageUrl: "/assets/meal-3.jpg",
      createdAt: new Date(Date.now() - 25 * 60_000),
      text: "Went the other way: spinach, pomegranate, a little sesame. Not fried rice anymore, but I loved it.",
    }).run();
    tx.insert(schema.reactions).values({
      attemptId: "olivia-bowl-1", creatorId: "soo", createdAt: ago(8, 11),
      text: "Leftover chicken is a real comfort-bowl move. And eating at the table? That’s the part I love most.",
    }).run();
  }, { behavior: "immediate" });
}
