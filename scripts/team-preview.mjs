import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const project = fileURLToPath(new URL("../", import.meta.url));
const preview = join(project, ".data", "team-preview");
const dataDir = join(preview, "pglite");
const timeline = JSON.parse(await readFile(new URL("./team-preview-fixtures.json", import.meta.url), "utf8"));

await mkdir(preview, { recursive: true });
const db = new PGlite(dataDir);
try {
  await migrate(drizzle(db), { migrationsFolder: join(project, "drizzle") });
  await db.transaction(async (tx) => {
    await tx.exec(`
      INSERT INTO users (id, name, role) VALUES ('olivia', 'Olivia', 'fan'), ('soo', 'Soo', 'creator')
      ON CONFLICT (id) DO NOTHING
    `);

    const previous = new Map();
    for (const [day, challenge, photo, title, note, reply] of timeline) {
      const id = `demo-map-${day}-${challenge}`;
      const filename = photo ? `${photo}.jpg` : "";
      const createdAt = `${day}T12:00:00+09:00`;

      await tx.query(`
        INSERT INTO attempts (id, user_id, challenge_id, title, note, visibility, request, image_url, filename, parent_id, created_at)
        VALUES ($1, 'olivia', $2, $3, $4, 'private', $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO NOTHING
      `, [id, challenge, title, note, Boolean(reply), filename ? `/assets/${filename}` : "", filename,
        previous.get(challenge) ?? null, createdAt]);

      if (reply) {
        await tx.query(`
          INSERT INTO reactions (attempt_id, creator_id, text, created_at)
          VALUES ($1, 'soo', $2, $3::timestamptz + interval '2 hours')
          ON CONFLICT (attempt_id) DO NOTHING
        `, [id, reply, createdAt]);
      }
      previous.set(challenge, id);
    }
  });
} finally {
  await db.close();
}

const server = spawn(process.execPath, [
  join(project, "node_modules", "next", "dist", "bin", "next"), "dev", "--hostname", "127.0.0.1",
], {
  cwd: project,
  stdio: "inherit",
  env: {
    ...process.env,
    DATABASE_URL: "",
    DEMO_MODE: "true",
    PGLITE_DIR: dataDir,
    UPLOAD_DIR: join(preview, "uploads"),
  },
});

server.on("exit", (code) => { process.exitCode = code ?? 0; });
