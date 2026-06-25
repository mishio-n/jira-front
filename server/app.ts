import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import type { DbClient } from "./db/client.js";
import { createAttachmentsRoute } from "./routes/attachments.js";
import { createTicketsRoute } from "./routes/tickets.js";
import { createUsersRoute } from "./routes/users.js";

type AppOptions = {
  db: DbClient;
  uploadDir: string;
};

export function createApp({ db, uploadDir }: AppOptions) {
  const app = new Hono();

  app.get("/api/health", (c) => c.json({ ok: true }));
  app.route("/api/users", createUsersRoute(db));
  app.route("/api/tickets", createTicketsRoute({ db, uploadDir }));
  app.route("/api/attachments", createAttachmentsRoute(db, uploadDir));

  app.use("/*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ root: "./dist", path: "index.html" }));

  return app;
}

