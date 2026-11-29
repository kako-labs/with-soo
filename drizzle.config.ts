// Schema changes: edit src/server/db/schema.ts, then `npm run db:generate`.
// Netlify applies the generated SQL in netlify/database/migrations on deploy.
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "netlify/database/migrations",
});
