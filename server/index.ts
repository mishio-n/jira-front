import { serve } from "@hono/node-server";
import { mkdir } from "node:fs/promises";
import { createApp } from "./app.js";
import { createDb } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";
import { seedDatabase } from "./db/seed.js";

const port = Number(process.env.PORT ?? 3000);
const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";

await mkdir(uploadDir, { recursive: true });
await runMigrations();
await seedDatabase();

const { db, pool } = createDb();
const app = createApp({ db, uploadDir });

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Server listening on http://localhost:${info.port}`);
});

process.on("SIGTERM", () => {
  pool.end().finally(() => process.exit(0));
});

