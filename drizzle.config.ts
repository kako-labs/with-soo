// 표 구조가 바뀌면 npm run db:generate 로 SQLite 마이그레이션을 만든다.
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle/sqlite",
  dbCredentials: { url: process.env.SQLITE_PATH || ".data/with-soo.sqlite" },
});
