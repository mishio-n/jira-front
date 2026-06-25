import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "./client.js";

export async function runMigrations() {
  const { db, pool } = createDb();

  try {
    await migrate(db, { migrationsFolder: "server/db/migrations" });
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
