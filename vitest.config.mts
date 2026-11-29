import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    // Each test file starts its own in-memory Postgres and applies all migrations;
    // under parallel load that can exceed the 5s default.
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
