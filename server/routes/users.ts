import { Hono } from "hono";
import { asc } from "drizzle-orm";
import type { DbClient } from "../db/client.js";
import { users } from "../db/schema.js";

export function createUsersRoute(db: DbClient) {
  const route = new Hono();

  route.get("/", async (c) => {
    const rows = await db.select().from(users).orderBy(asc(users.role), asc(users.name));
    return c.json(rows);
  });

  return route;
}

