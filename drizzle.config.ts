// 표 구조(src/server/db/schema.ts)가 바뀌면: npm run db:generate → drizzle/ 에 SQL이 생긴다.
// 앱은 시작할 때 drizzle/ 의 SQL을 자동으로 적용한다 (src/server/db/index.ts).
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
});
