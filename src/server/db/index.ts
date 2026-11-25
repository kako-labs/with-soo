// DB 연결. 설정 하나로 바뀐다.
//   DATABASE_URL 있음 → 진짜 Postgres 서버 (Render 등)
//   DATABASE_URL 없음 → 내 컴퓨터 파일 안의 Postgres (PGlite, .data/pglite). 설치할 것 없음
// 표 구조와 쿼리는 둘 다 같다. 처음 쓸 때 drizzle/ 폴더의 마이그레이션을 적용하고 데모 사용자를 넣는다.
import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const MIGRATIONS = path.join(process.cwd(), "drizzle");

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    const pool = new Pool({
      connectionString: url,
      // 클라우드 Postgres는 SSL(인증서 검증 포함). 내 컴퓨터의 Postgres 서버면 DATABASE_SSL=false
      ssl: process.env.DATABASE_SSL === "false" ? false : true,
    });
    const db = drizzle(pool, { schema });
    await migrate(db, { migrationsFolder: MIGRATIONS });
    return db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = process.env.PGLITE_DIR || path.join(process.cwd(), ".data", "pglite");
  // 처음 실행이면 폴더가 없다 → 만들어 둔다
  const { mkdir } = await import("node:fs/promises");
  await mkdir(path.dirname(/*turbopackIgnore: true*/ dir), { recursive: true });
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  // 쿼리 API는 node-postgres 쪽과 같다
  return db as unknown as Db;
}

async function seed(db: Db) {
  // 데모 사용자: 팬 Olivia, 크리에이터 Soo (로그인이 붙어도 심사용 데모 계정으로 남긴다)
  await db
    .insert(schema.users)
    .values([
      { id: "olivia", name: "Olivia", role: "fan" },
      { id: "soo", name: "Soo", role: "creator" },
    ])
    .onConflictDoNothing();

  // 처음 만든 DB면 Olivia가 지난 열흘 동안 실제로 쓴 것 같은 기록을 넣는다 (시연용)
  const [any] = await db.select({ id: schema.attempts.id }).from(schema.attempts).where(eq(schema.attempts.userId, "olivia")).limit(1);
  if (any) return;
  const ago = (days: number, hour: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, 20, 0, 0);
    return d;
  };
  await db.update(schema.users).set({ circle: true }).where(eq(schema.users.id, "olivia"));
  await db.insert(schema.attempts).values([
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
  ]);
  await db.insert(schema.messages).values({
    id: "olivia-msg-1", challengeId: "lounge", userId: "olivia", imageUrl: "/assets/meal-3.jpg",
    createdAt: new Date(Date.now() - 25 * 60_000),
    text: "Went the other way: spinach, pomegranate, a little sesame. Not fried rice anymore, but I loved it.",
  });
  await db.insert(schema.reactions).values({
    attemptId: "olivia-bowl-1", creatorId: "soo", createdAt: ago(8, 11),
    text: "Leftover chicken is a real comfort-bowl move. And eating at the table? That’s the part I love most.",
  });
}

// 개발 중 파일이 다시 읽혀도 연결을 하나만 쓰게 전역에 둔다
const g = globalThis as unknown as { __withSooDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  if (!g.__withSooDb) {
    g.__withSooDb = connect()
      .then(async (db) => {
        await seed(db);
        return db;
      })
      .catch((e) => {
        g.__withSooDb = undefined;
        throw e;
      });
  }
  return g.__withSooDb;
}

export { schema };
