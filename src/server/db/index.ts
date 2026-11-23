// DB 연결. 설정 하나로 바뀐다.
//   DATABASE_URL 있음 → 진짜 Postgres 서버 (Render 등)
//   DATABASE_URL 없음 → 내 컴퓨터 파일 안의 Postgres (PGlite, .data/pglite). 설치할 것 없음
// 표 구조와 쿼리는 둘 다 같다. 처음 쓸 때 drizzle/ 폴더의 마이그레이션을 적용하고 데모 사용자를 넣는다.
import path from "node:path";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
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
