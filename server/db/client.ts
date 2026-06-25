import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";
import { requestNumberSequence } from "./schema.js";
import { formatRequestNumber } from "../domain/requestNumber.js";

const { Pool } = pg;

export function createPool(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }

  return new Pool({ connectionString });
}

export function createDb(connectionString = process.env.DATABASE_URL) {
  const pool = createPool(connectionString);

  return {
    pool,
    db: drizzle(pool, { schema }),
  };
}

export type DbClient = ReturnType<typeof createDb>["db"];

export async function allocateRequestNumber(db: DbClient) {
  const result = await db.execute<{ value: number | string }>(
    sql`select nextval(${requestNumberSequence.seqName}::regclass)::integer as value`,
  );
  const value = result.rows[0]?.value;

  if (value === undefined) {
    throw new Error("Failed to allocate request number");
  }

  return formatRequestNumber(Number(value));
}
