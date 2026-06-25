# Local Persistent Inquiry System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert the current front-end mock into a locally persistent inquiry management system that runs with Docker Compose, Hono, Drizzle, PostgreSQL, and local attachment storage.

**Architecture:** Keep the existing React/Vite UI, add a Hono API in the same Node application, and persist all inquiry data to PostgreSQL through Drizzle. In the final local demo, the Hono app serves both `/api/*` routes and the built front-end assets, while Docker Compose runs `app + postgres` and mounts volumes for database data and uploaded files.

**Tech Stack:** React, Vite, TypeScript, Hono, Drizzle ORM, drizzle-kit, node-postgres, PostgreSQL, Docker Compose, Vitest, Playwright.

---

## Source Spec

Implement the approved design in `docs/superpowers/specs/2026-06-25-local-persistent-inquiry-system-design.md`.

## Scope Check

The spec spans the front end, API, database, file storage, and Docker runtime. These are coupled through one demo flow and should ship together, but the implementation must proceed in layers:

1. Shared domain/API contracts.
2. Database schema, migrations, and seed.
3. API services and routes.
4. Front-end API client and screen rewiring.
5. Docker Compose packaging.
6. E2E and final local persistence verification.

## File Structure

- Modify `package.json`: add server, database, and Docker-friendly scripts and dependencies.
- Modify `tsconfig.json`: include `server` and config files needed by Hono/Drizzle.
- Create `tsconfig.server.json`: build server TypeScript to `dist-server`.
- Create `compose.yml`: `app + postgres` services and volumes.
- Create `Dockerfile`: builds React assets and server, runs the Hono app.
- Create `.dockerignore`: keep Docker context small.
- Create `.env.example`: local database/upload configuration.
- Create `drizzle.config.ts`: drizzle-kit configuration.
- Create `server/db/schema.ts`: Drizzle table definitions.
- Create `server/db/client.ts`: PostgreSQL pool and Drizzle client.
- Create `server/db/migrate.ts`: migration runner.
- Create `server/db/seed.ts`: idempotent seed.
- Create `server/domain/requestNumber.ts`: `REQ-0001` generation helpers.
- Create `server/domain/title.ts`: title generation helper shared conceptually with UI.
- Create `server/storage/localStorage.ts`: local attachment storage helper.
- Create `server/services/ticketService.ts`: ticket/message/read-state database operations.
- Create `server/routes/users.ts`: users API.
- Create `server/routes/tickets.ts`: tickets/messages API.
- Create `server/routes/attachments.ts`: attachment download API.
- Create `server/app.ts`: Hono app composition and static front-end serving.
- Create `server/index.ts`: startup migration, seed, and Node server.
- Modify `src/domain/types.ts`: replace Jira-style model with API-facing request-number model.
- Delete `src/domain/fixtures.ts`: seed data moves to PostgreSQL.
- Delete `src/domain/ticketService.ts`: ticket mutation moves to the API and database service.
- Delete `src/domain/ticketService.test.ts`: covered by server domain/service tests.
- Create `src/api/client.ts`: front-end API client.
- Modify `src/App.tsx`: fetch users/tickets/detail from API and remove front-end-only source of truth.
- Modify `src/components/*`: rename Jira-specific labels, support message attachments, and wire upload/download controls.
- Replace `src/components/JiraAlternative.tsx` with `src/components/SystemArchitecture.tsx`.
- Modify `tests/demo-flow.spec.ts`: run against persistent API-backed app, cover upload/download and reload persistence.

## Implementation Tasks

### Task 1: Add Server and Database Tooling Scaffold

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `tsconfig.json`
- Create: `tsconfig.server.json`
- Create: `.env.example`
- Create: `.dockerignore`

- [ ] **Step 1: Update package scripts and dependencies**

Modify `package.json` so it keeps existing front-end scripts and adds server/database scripts:

```json
{
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "dev:api": "tsx watch server/index.ts",
    "build": "tsc -b && vite build && tsc -p tsconfig.server.json",
    "preview": "vite preview --host 127.0.0.1",
    "start": "node dist-server/index.js",
    "test": "vitest run src server --passWithNoTests",
    "test:watch": "vitest",
    "e2e": "playwright test tests --pass-with-no-tests",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "tsx server/db/migrate.ts",
    "db:seed": "tsx server/db/seed.ts"
  },
  "dependencies": {
    "@hono/node-server": "^2.0.6",
    "drizzle-orm": "^0.45.2",
    "hono": "^4.12.27",
    "lucide-react": "^1.21.0",
    "pg": "^8.22.0",
    "react": "^19.2.7",
    "react-dom": "^19.2.7"
  },
  "devDependencies": {
    "@types/pg": "^8.20.0",
    "drizzle-kit": "^0.31.10",
    "tsx": "^4.22.4"
  }
}
```

Keep the existing dev dependencies that are already present. Let `npm install` resolve exact versions into `package-lock.json`.

- [ ] **Step 2: Install dependencies**

Run:

```bash
npm install
```

Expected:

- `package-lock.json` updates.
- `npm audit` reports no critical install failure.

- [ ] **Step 3: Update TypeScript configuration**

Modify `tsconfig.json` so `server` is included:

```json
{
  "include": ["src", "tests", "server", "drizzle.config.ts"]
}
```

Preserve existing compiler options and references.

Create `tsconfig.server.json`:

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "noEmit": false,
    "outDir": "dist-server",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "types": ["node"],
    "tsBuildInfoFile": "node_modules/.cache/tsconfig.server.tsbuildinfo"
  },
  "include": ["server/**/*.ts"]
}
```

- [ ] **Step 4: Add local environment example**

Create `.env.example`:

```dotenv
DATABASE_URL=postgres://inquiry:inquiry@postgres:5432/inquiry
PORT=3000
UPLOAD_DIR=/app/uploads
NODE_ENV=production
```

- [ ] **Step 5: Add Docker ignore file**

Create `.dockerignore`:

```text
node_modules
dist
dist-server
.git
.worktrees
.superpowers
playwright-report
test-results
coverage
*.log
```

- [ ] **Step 6: Verify tooling scaffold**

Run:

```bash
npm run build
npm test
```

Expected:

- Build passes.
- Existing unit tests pass.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json tsconfig.json tsconfig.server.json .env.example .dockerignore
git commit -m "chore: add server and database tooling"
```

### Task 2: Define Drizzle Schema, Migrations, and Seed Data

**Files:**
- Create: `drizzle.config.ts`
- Create: `server/db/schema.ts`
- Create: `server/db/client.ts`
- Create: `server/db/migrate.ts`
- Create: `server/db/seed.ts`
- Create: `server/domain/requestNumber.ts`
- Create: `server/domain/title.ts`
- Create: `server/domain/requestNumber.test.ts`
- Create: `server/domain/title.test.ts`

- [ ] **Step 1: Add request number and title tests**

Create `server/domain/requestNumber.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { formatRequestNumber, nextRequestNumber } from "./requestNumber";

describe("request number helpers", () => {
  it("formats request numbers as REQ-0001", () => {
    expect(formatRequestNumber(1)).toBe("REQ-0001");
    expect(formatRequestNumber(42)).toBe("REQ-0042");
    expect(formatRequestNumber(12345)).toBe("REQ-12345");
  });

  it("computes the next request number from existing values", () => {
    expect(nextRequestNumber([])).toBe("REQ-0001");
    expect(nextRequestNumber(["REQ-0001", "REQ-0010", "INVALID"])).toBe("REQ-0011");
  });
});
```

Create `server/domain/title.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { generateTitle } from "./title";

describe("generateTitle", () => {
  it("uses the first line and trims trailing punctuation", () => {
    expect(generateTitle("VPNに接続できません。\n詳細です")).toBe("VPNに接続できません");
  });

  it("falls back for blank input", () => {
    expect(generateTitle("   ")).toBe("新しい問い合わせ");
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run:

```bash
npm test -- server/domain
```

Expected:

- Fails because helper modules do not exist.

- [ ] **Step 3: Implement domain helpers**

Create `server/domain/requestNumber.ts`:

```ts
const REQUEST_NUMBER_PREFIX = "REQ-";

export function formatRequestNumber(value: number) {
  return `${REQUEST_NUMBER_PREFIX}${String(value).padStart(4, "0")}`;
}

export function nextRequestNumber(existingRequestNumbers: string[]) {
  const max = existingRequestNumbers.reduce((currentMax, requestNumber) => {
    const match = /^REQ-(\d+)$/u.exec(requestNumber);
    if (!match) {
      return currentMax;
    }
    return Math.max(currentMax, Number(match[1]));
  }, 0);

  return formatRequestNumber(max + 1);
}
```

Create `server/domain/title.ts`:

```ts
export function generateTitle(body: string) {
  const firstLine = body.trim().split(/\r?\n/u)[0] ?? "";
  return firstLine.replace(/[。.!！?？\s]+$/u, "").slice(0, 48) || "新しい問い合わせ";
}
```

- [ ] **Step 4: Add Drizzle config**

Create `drizzle.config.ts`:

```ts
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./server/db/schema.ts",
  out: "./server/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://inquiry:inquiry@localhost:5432/inquiry",
  },
});
```

- [ ] **Step 5: Define database schema**

Create `server/db/schema.ts`:

```ts
import { relations } from "drizzle-orm";
import {
  bigint,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["requester", "agent"]);
export const ticketStatus = pgEnum("ticket_status", ["new", "in_progress", "waiting_for_user", "done"]);
export const messageVisibility = pgEnum("message_visibility", ["public"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  department: varchar("department", { length: 120 }).notNull(),
  role: userRole("role").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tickets = pgTable(
  "tickets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    requestNumber: varchar("request_number", { length: 32 }).notNull().unique(),
    title: varchar("title", { length: 160 }).notNull(),
    status: ticketStatus("status").notNull().default("new"),
    requesterId: uuid("requester_id").notNull().references(() => users.id),
    assigneeId: uuid("assignee_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    requesterIdx: index("tickets_requester_idx").on(table.requesterId),
    assigneeIdx: index("tickets_assignee_idx").on(table.assigneeId),
    updatedIdx: index("tickets_updated_idx").on(table.updatedAt),
  }),
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketId: uuid("ticket_id").notNull().references(() => tickets.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id").notNull().references(() => users.id),
    body: text("body").notNull(),
    visibility: messageVisibility("visibility").notNull().default("public"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    ticketIdx: index("messages_ticket_idx").on(table.ticketId),
  }),
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messageId: uuid("message_id").notNull().references(() => messages.id, { onDelete: "cascade" }),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    storedName: varchar("stored_name", { length: 255 }).notNull().unique(),
    mimeType: varchar("mime_type", { length: 160 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    messageIdx: index("attachments_message_idx").on(table.messageId),
  }),
);

export const ticketReads = pgTable(
  "ticket_reads",
  {
    ticketId: uuid("ticket_id").notNull().references(() => tickets.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.ticketId, table.userId] }),
  }),
);

export const usersRelations = relations(users, ({ many }) => ({
  requestedTickets: many(tickets, { relationName: "requester" }),
  assignedTickets: many(tickets, { relationName: "assignee" }),
  messages: many(messages),
}));

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  requester: one(users, {
    fields: [tickets.requesterId],
    references: [users.id],
    relationName: "requester",
  }),
  assignee: one(users, {
    fields: [tickets.assigneeId],
    references: [users.id],
    relationName: "assignee",
  }),
  messages: many(messages),
  reads: many(ticketReads),
}));

export const messagesRelations = relations(messages, ({ one, many }) => ({
  ticket: one(tickets, { fields: [messages.ticketId], references: [tickets.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
  attachments: many(attachments),
}));
```

- [ ] **Step 6: Add database client**

Create `server/db/client.ts`:

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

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
```

- [ ] **Step 7: Add migration runner**

Create `server/db/migrate.ts`:

```ts
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createDb } from "./client";

export async function runMigrations() {
  const { db, pool } = createDb();
  try {
    await migrate(db, { migrationsFolder: "server/db/migrations" });
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
```

- [ ] **Step 8: Add idempotent seed**

Create `server/db/seed.ts` with stable seed emails and request number:

```ts
import { eq } from "drizzle-orm";
import { createDb } from "./client";
import { messages, tickets, users } from "./schema";

const seedUsers = [
  { name: "佐藤 花子", email: "hanako.sato@example.co.jp", department: "経理部", role: "requester" as const },
  { name: "田中 一郎", email: "ichiro.tanaka@example.co.jp", department: "インフラ部", role: "agent" as const },
  { name: "鈴木 美咲", email: "misaki.suzuki@example.co.jp", department: "インフラ部", role: "agent" as const },
];

export async function seedDatabase() {
  const { db, pool } = createDb();
  try {
    const createdUsers = [];
    for (const seedUser of seedUsers) {
      const existing = await db.query.users.findFirst({ where: eq(users.email, seedUser.email) });
      if (existing) {
        createdUsers.push(existing);
        continue;
      }
      const [created] = await db.insert(users).values(seedUser).returning();
      createdUsers.push(created);
    }

    const requester = createdUsers.find((user) => user.email === "hanako.sato@example.co.jp");
    const agent = createdUsers.find((user) => user.email === "misaki.suzuki@example.co.jp");
    if (!requester || !agent) {
      throw new Error("Seed users were not created");
    }

    const existingTicket = await db.query.tickets.findFirst({
      where: eq(tickets.requestNumber, "REQ-0001"),
    });
    if (!existingTicket) {
      const [ticket] = await db
        .insert(tickets)
        .values({
          requestNumber: "REQ-0001",
          title: "社内Wi-Fiが断続的に切断されます",
          status: "in_progress",
          requesterId: requester.id,
          assigneeId: agent.id,
        })
        .returning();

      await db.insert(messages).values([
        {
          ticketId: ticket.id,
          senderId: requester.id,
          body: "会議室Aで社内Wi-Fiが断続的に切断されます。",
        },
        {
          ticketId: ticket.id,
          senderId: agent.id,
          body: "アクセスポイントのログを確認しています。",
        },
      ]);
    }
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
```

- [ ] **Step 9: Generate migration**

Run:

```bash
npm run db:generate
```

Expected:

- A SQL migration appears under `server/db/migrations`.

- [ ] **Step 10: Run tests and build**

Run:

```bash
npm test -- server/domain
npm run build
```

Expected:

- Domain tests pass.
- Build passes.

- [ ] **Step 11: Commit**

```bash
git add drizzle.config.ts server/db server/domain package.json package-lock.json
git commit -m "feat: add persistent database schema"
```

### Task 3: Implement Ticket Service and API Serialization

**Files:**
- Create: `server/services/ticketService.ts`
- Create: `server/services/ticketService.test.ts`
- Create: `server/api/types.ts`
- Modify: `server/domain/requestNumber.ts`

- [ ] **Step 1: Add service tests with a fake repository boundary**

Create `server/services/ticketService.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { computeUnread, mapStatusToUi, normalizeTicketBody } from "./ticketService";

describe("ticket service pure helpers", () => {
  it("normalizes non-empty bodies", () => {
    expect(normalizeTicketBody("  VPNに接続できません。  ")).toBe("VPNに接続できません。");
    expect(() => normalizeTicketBody("   ")).toThrow("body is required");
  });

  it("maps database statuses to UI labels", () => {
    expect(mapStatusToUi("new")).toBe("New");
    expect(mapStatusToUi("in_progress")).toBe("In Progress");
    expect(mapStatusToUi("waiting_for_user")).toBe("Waiting for User");
    expect(mapStatusToUi("done")).toBe("Done");
  });

  it("computes unread from latest message time and read time", () => {
    expect(computeUnread(new Date("2026-06-25T10:00:00Z"), undefined)).toBe(true);
    expect(computeUnread(new Date("2026-06-25T10:00:00Z"), new Date("2026-06-25T10:01:00Z"))).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
npm test -- server/services/ticketService.test.ts
```

Expected:

- Fails because service module does not exist.

- [ ] **Step 3: Define API types**

Create `server/api/types.ts`:

```ts
export type ApiUser = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: "requester" | "agent";
};

export type ApiStatus = "New" | "In Progress" | "Waiting for User" | "Done";

export type ApiAttachment = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
};

export type ApiMessage = {
  id: string;
  sender: ApiUser;
  body: string;
  createdAt: string;
  attachments: ApiAttachment[];
};

export type ApiTicketSummary = {
  id: string;
  requestNumber: string;
  title: string;
  status: ApiStatus;
  requester: ApiUser;
  assignee: ApiUser | null;
  updatedAt: string;
  unread: boolean;
};

export type ApiTicketDetail = ApiTicketSummary & {
  createdAt: string;
  messages: ApiMessage[];
};
```

- [ ] **Step 4: Implement pure helpers and service shell**

Create `server/services/ticketService.ts`:

```ts
import { desc, eq, inArray, sql } from "drizzle-orm";
import type { ApiStatus } from "../api/types";
import type { DbClient } from "../db/client";
import { attachments, messages, ticketReads, tickets } from "../db/schema";
import { generateTitle } from "../domain/title";
import { nextRequestNumber } from "../domain/requestNumber";

export type DbStatus = "new" | "in_progress" | "waiting_for_user" | "done";

export function normalizeTicketBody(body: string) {
  const normalized = body.trim();
  if (!normalized) {
    throw new Error("body is required");
  }
  return normalized;
}

export function mapStatusToUi(status: DbStatus): ApiStatus {
  const map: Record<DbStatus, ApiStatus> = {
    new: "New",
    in_progress: "In Progress",
    waiting_for_user: "Waiting for User",
    done: "Done",
  };
  return map[status];
}

export function mapStatusToDb(status: ApiStatus): DbStatus {
  const map: Record<ApiStatus, DbStatus> = {
    New: "new",
    "In Progress": "in_progress",
    "Waiting for User": "waiting_for_user",
    Done: "done",
  };
  return map[status];
}

export function computeUnread(latestMessageAt: Date | undefined, lastReadAt: Date | undefined) {
  if (!latestMessageAt) {
    return false;
  }
  if (!lastReadAt) {
    return true;
  }
  return latestMessageAt.getTime() > lastReadAt.getTime();
}

export async function allocateRequestNumber(db: DbClient) {
  const rows = await db.select({ requestNumber: tickets.requestNumber }).from(tickets);
  return nextRequestNumber(rows.map((row) => row.requestNumber));
}

export async function createTicketRecord(input: {
  db: DbClient;
  requesterId: string;
  body: string;
}) {
  const body = normalizeTicketBody(input.body);
  const requestNumber = await allocateRequestNumber(input.db);
  const [ticket] = await input.db
    .insert(tickets)
    .values({
      requestNumber,
      title: generateTitle(body),
      requesterId: input.requesterId,
    })
    .returning();
  const [message] = await input.db
    .insert(messages)
    .values({ ticketId: ticket.id, senderId: input.requesterId, body })
    .returning();
  return { ticket, message };
}

export async function addMessageRecord(input: {
  db: DbClient;
  ticketId: string;
  senderId: string;
  body: string;
}) {
  const body = normalizeTicketBody(input.body);
  const [message] = await input.db
    .insert(messages)
    .values({ ticketId: input.ticketId, senderId: input.senderId, body })
    .returning();
  await input.db.update(tickets).set({ updatedAt: new Date() }).where(eq(tickets.id, input.ticketId));
  return message;
}

export async function markTicketRead(input: { db: DbClient; ticketId: string; userId: string }) {
  await input.db
    .insert(ticketReads)
    .values({ ticketId: input.ticketId, userId: input.userId, lastReadAt: new Date() })
    .onConflictDoUpdate({
      target: [ticketReads.ticketId, ticketReads.userId],
      set: { lastReadAt: new Date() },
    });
}
```

This task creates database operations used by routes. Later tasks will add serializers that join users/messages/attachments as needed.

- [ ] **Step 5: Run tests and build**

Run:

```bash
npm test -- server/services/ticketService.test.ts
npm run build
```

Expected:

- Tests pass.
- Build passes.

- [ ] **Step 6: Commit**

```bash
git add server/services server/api server/domain/requestNumber.ts
git commit -m "feat: add ticket service helpers"
```

### Task 4: Implement Local Attachment Storage

**Files:**
- Create: `server/storage/localStorage.ts`
- Create: `server/storage/localStorage.test.ts`
- Modify: `server/services/ticketService.ts`

- [ ] **Step 1: Add storage tests**

Create `server/storage/localStorage.test.ts`:

```ts
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { afterEach, describe, expect, it } from "vitest";
import { createStoredName, saveAttachmentFile } from "./localStorage";

let tempDir = "";

afterEach(async () => {
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
    tempDir = "";
  }
});

describe("local attachment storage", () => {
  it("creates a safe stored name", () => {
    expect(createStoredName("hello world.png")).toMatch(/^[a-f0-9-]+-hello-world\\.png$/u);
  });

  it("saves file bytes to the upload directory", async () => {
    tempDir = await mkdtemp(join(tmpdir(), "uploads-"));
    const saved = await saveAttachmentFile({
      uploadDir: tempDir,
      originalName: "error.png",
      bytes: Buffer.from("file"),
    });
    await expect(readFile(join(tempDir, saved.storedName), "utf8")).resolves.toBe("file");
  });
});
```

- [ ] **Step 2: Run test to verify failure**

Run:

```bash
npm test -- server/storage/localStorage.test.ts
```

Expected:

- Fails because storage module does not exist.

- [ ] **Step 3: Implement local storage helper**

Create `server/storage/localStorage.ts`:

```ts
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

function sanitizeFilename(name: string) {
  return name
    .normalize("NFKC")
    .replace(/[\\/]/gu, "-")
    .replace(/[^a-zA-Z0-9._-]+/gu, "-")
    .replace(/-+/gu, "-")
    .replace(/^-|-$/gu, "")
    .slice(0, 120) || "attachment";
}

export function createStoredName(originalName: string) {
  return `${randomUUID()}-${sanitizeFilename(originalName)}`;
}

export async function saveAttachmentFile(input: {
  uploadDir: string;
  originalName: string;
  bytes: Buffer;
}) {
  await mkdir(input.uploadDir, { recursive: true });
  const storedName = createStoredName(input.originalName);
  const path = join(input.uploadDir, storedName);
  await writeFile(path, input.bytes);
  return { storedName, path };
}

export async function readAttachmentFile(uploadDir: string, storedName: string) {
  return readFile(join(uploadDir, storedName));
}
```

- [ ] **Step 4: Add attachment metadata insert helper**

Append to `server/services/ticketService.ts`:

```ts
export async function addAttachmentRecords(input: {
  db: DbClient;
  messageId: string;
  files: Array<{
    originalName: string;
    storedName: string;
    mimeType: string;
    sizeBytes: number;
  }>;
}) {
  if (input.files.length === 0) {
    return [];
  }

  return input.db
    .insert(attachments)
    .values(
      input.files.map((file) => ({
        messageId: input.messageId,
        originalName: file.originalName,
        storedName: file.storedName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
      })),
    )
    .returning();
}
```

- [ ] **Step 5: Run tests and build**

Run:

```bash
npm test -- server/storage server/services
npm run build
```

Expected:

- Tests pass.
- Build passes.

- [ ] **Step 6: Commit**

```bash
git add server/storage server/services/ticketService.ts
git commit -m "feat: add local attachment storage"
```

### Task 5: Implement Hono API Routes

**Files:**
- Create: `server/routes/users.ts`
- Create: `server/routes/tickets.ts`
- Create: `server/routes/attachments.ts`
- Create: `server/app.ts`
- Create: `server/index.ts`
- Modify: `server/services/ticketService.ts`
- Modify: `package.json`

- [ ] **Step 1: Add Hono app composition**

Create `server/app.ts`:

```ts
import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/serve-static";
import type { DbClient } from "./db/client";
import { createAttachmentsRoute } from "./routes/attachments";
import { createTicketsRoute } from "./routes/tickets";
import { createUsersRoute } from "./routes/users";

export type AppBindings = {
  Variables: {
    db: DbClient;
    uploadDir: string;
  };
};

export function createApp(input: { db: DbClient; uploadDir: string }) {
  const app = new Hono<AppBindings>();

  app.use("*", async (c, next) => {
    c.set("db", input.db);
    c.set("uploadDir", input.uploadDir);
    await next();
  });

  if (process.env.NODE_ENV !== "production") {
    app.use("/api/*", cors());
  }

  app.route("/api/users", createUsersRoute());
  app.route("/api/tickets", createTicketsRoute());
  app.route("/api/attachments", createAttachmentsRoute());

  app.get("*", serveStatic({ root: "./dist" }));
  app.get("*", serveStatic({ path: "./dist/index.html" }));

  return app;
}
```

- [ ] **Step 2: Add users route**

Create `server/routes/users.ts`:

```ts
import { Hono } from "hono";
import { asc } from "drizzle-orm";
import type { AppBindings } from "../app";
import { users } from "../db/schema";

export function createUsersRoute() {
  const route = new Hono<AppBindings>();

  route.get("/", async (c) => {
    const db = c.get("db");
    const rows = await db.select().from(users).orderBy(asc(users.role), asc(users.name));
    return c.json({ users: rows });
  });

  return route;
}
```

- [ ] **Step 3: Add ticket serializers and routes**

Extend `server/services/ticketService.ts` with list/detail functions. Keep them straightforward even if not perfectly optimized:

```ts
export async function listTicketSummaries(input: {
  db: DbClient;
  viewerId: string;
  scope: "mine" | "all";
}) {
  const allTickets = await input.db.query.tickets.findMany({
    with: { requester: true, assignee: true, messages: true, reads: true },
    orderBy: [desc(tickets.updatedAt)],
  });

  return allTickets
    .filter((ticket) => input.scope === "all" || ticket.requesterId === input.viewerId)
    .map((ticket) => {
      const latestMessageAt = ticket.messages
        .map((message) => message.createdAt)
        .sort((a, b) => b.getTime() - a.getTime())[0];
      const read = ticket.reads.find((item) => item.userId === input.viewerId);
      return {
        id: ticket.id,
        requestNumber: ticket.requestNumber,
        title: ticket.title,
        status: mapStatusToUi(ticket.status),
        requester: ticket.requester,
        assignee: ticket.assignee ?? null,
        updatedAt: ticket.updatedAt.toISOString(),
        unread: computeUnread(latestMessageAt, read?.lastReadAt),
      };
    });
}

export async function getTicketDetail(input: { db: DbClient; ticketId: string; viewerId: string }) {
  const ticket = await input.db.query.tickets.findFirst({
    where: eq(tickets.id, input.ticketId),
    with: {
      requester: true,
      assignee: true,
      reads: true,
      messages: {
        with: { sender: true, attachments: true },
        orderBy: [messages.createdAt],
      },
    },
  });
  if (!ticket) {
    return undefined;
  }
  await markTicketRead({ db: input.db, ticketId: input.ticketId, userId: input.viewerId });
  return {
    id: ticket.id,
    requestNumber: ticket.requestNumber,
    title: ticket.title,
    status: mapStatusToUi(ticket.status),
    requester: ticket.requester,
    assignee: ticket.assignee ?? null,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    unread: false,
    messages: ticket.messages.map((message) => ({
      id: message.id,
      sender: message.sender,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
      attachments: message.attachments.map((attachment) => ({
        id: attachment.id,
        originalName: attachment.originalName,
        mimeType: attachment.mimeType,
        sizeBytes: attachment.sizeBytes,
        downloadUrl: `/api/attachments/${attachment.id}/download`,
      })),
    })),
  };
}
```

Create `server/routes/tickets.ts`:

```ts
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import type { AppBindings } from "../app";
import { attachments, tickets } from "../db/schema";
import {
  addAttachmentRecords,
  addMessageRecord,
  createTicketRecord,
  getTicketDetail,
  listTicketSummaries,
  mapStatusToDb,
} from "../services/ticketService";
import { saveAttachmentFile } from "../storage/localStorage";

async function filesFromForm(form: FormData, uploadDir: string) {
  const uploaded = [];
  for (const value of form.getAll("attachments")) {
    if (!(value instanceof File) || value.size === 0) {
      continue;
    }
    const bytes = Buffer.from(await value.arrayBuffer());
    const saved = await saveAttachmentFile({
      uploadDir,
      originalName: value.name,
      bytes,
    });
    uploaded.push({
      originalName: value.name,
      storedName: saved.storedName,
      mimeType: value.type || "application/octet-stream",
      sizeBytes: value.size,
    });
  }
  return uploaded;
}

export function createTicketsRoute() {
  const route = new Hono<AppBindings>();

  route.get("/", async (c) => {
    const viewerId = c.req.query("viewerId");
    const scope = c.req.query("scope") === "all" ? "all" : "mine";
    if (!viewerId) return c.json({ error: "viewerId is required" }, 400);
    const tickets = await listTicketSummaries({ db: c.get("db"), viewerId, scope });
    return c.json({ tickets });
  });

  route.post("/", async (c) => {
    const form = await c.req.formData();
    const requesterId = String(form.get("requesterId") ?? "");
    const body = String(form.get("body") ?? "");
    if (!requesterId || !body.trim()) return c.json({ error: "requesterId and body are required" }, 400);
    const created = await createTicketRecord({ db: c.get("db"), requesterId, body });
    const files = await filesFromForm(form, c.get("uploadDir"));
    await addAttachmentRecords({ db: c.get("db"), messageId: created.message.id, files });
    const detail = await getTicketDetail({ db: c.get("db"), ticketId: created.ticket.id, viewerId: requesterId });
    return c.json({ ticket: detail }, 201);
  });

  route.get("/:id", async (c) => {
    const viewerId = c.req.query("viewerId");
    if (!viewerId) return c.json({ error: "viewerId is required" }, 400);
    const detail = await getTicketDetail({ db: c.get("db"), ticketId: c.req.param("id"), viewerId });
    if (!detail) return c.json({ error: "ticket not found" }, 404);
    return c.json({ ticket: detail });
  });

  route.patch("/:id", async (c) => {
    const db = c.get("db");
    const body = await c.req.json();
    const patch: Partial<typeof tickets.$inferInsert> = { updatedAt: new Date() };
    if ("assigneeId" in body) patch.assigneeId = body.assigneeId || null;
    if ("status" in body) patch.status = mapStatusToDb(body.status);
    const [updated] = await db.update(tickets).set(patch).where(eq(tickets.id, c.req.param("id"))).returning();
    if (!updated) return c.json({ error: "ticket not found" }, 404);
    return c.json({ ticket: updated });
  });

  route.post("/:id/messages", async (c) => {
    const form = await c.req.formData();
    const senderId = String(form.get("senderId") ?? "");
    const body = String(form.get("body") ?? "");
    if (!senderId || !body.trim()) return c.json({ error: "senderId and body are required" }, 400);
    const message = await addMessageRecord({ db: c.get("db"), ticketId: c.req.param("id"), senderId, body });
    const files = await filesFromForm(form, c.get("uploadDir"));
    await addAttachmentRecords({ db: c.get("db"), messageId: message.id, files });
    const detail = await getTicketDetail({ db: c.get("db"), ticketId: c.req.param("id"), viewerId: senderId });
    return c.json({ ticket: detail }, 201);
  });

  return route;
}
```

- [ ] **Step 4: Add attachment download route**

Create `server/routes/attachments.ts`:

```ts
import { Hono } from "hono";
import { eq } from "drizzle-orm";
import type { AppBindings } from "../app";
import { attachments } from "../db/schema";
import { readAttachmentFile } from "../storage/localStorage";

export function createAttachmentsRoute() {
  const route = new Hono<AppBindings>();

  route.get("/:id/download", async (c) => {
    const db = c.get("db");
    const attachment = await db.query.attachments.findFirst({
      where: eq(attachments.id, c.req.param("id")),
    });
    if (!attachment) return c.json({ error: "attachment not found" }, 404);

    try {
      const file = await readAttachmentFile(c.get("uploadDir"), attachment.storedName);
      c.header("content-type", attachment.mimeType);
      c.header("content-disposition", `attachment; filename*=UTF-8''${encodeURIComponent(attachment.originalName)}`);
      return c.body(file);
    } catch {
      return c.json({ error: "attachment file not found" }, 404);
    }
  });

  return route;
}
```

- [ ] **Step 5: Add server entrypoint**

Create `server/index.ts`:

```ts
import { serve } from "@hono/node-server";
import { createDb } from "./db/client";
import { runMigrations } from "./db/migrate";
import { seedDatabase } from "./db/seed";
import { createApp } from "./app";

async function main() {
  await runMigrations();
  await seedDatabase();

  const { db } = createDb();
  const port = Number(process.env.PORT ?? 3000);
  const uploadDir = process.env.UPLOAD_DIR ?? "./uploads";
  const app = createApp({ db, uploadDir });

  serve({ fetch: app.fetch, port });
  console.log(`Inquiry app listening on http://localhost:${port}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

- [ ] **Step 6: Run build**

Run:

```bash
npm run build
```

Expected:

- Server and front end compile.

- [ ] **Step 7: Commit**

```bash
git add server package.json package-lock.json
git commit -m "feat: add Hono inquiry API"
```

### Task 6: Add Docker Compose Runtime

**Files:**
- Create: `compose.yml`
- Create: `Dockerfile`
- Modify: `.env.example`
- Modify: `package.json`

- [ ] **Step 1: Create Dockerfile**

Create `Dockerfile`:

```Dockerfile
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS build
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/dist-server ./dist-server
COPY --from=build /app/server/db/migrations ./server/db/migrations
RUN mkdir -p /app/uploads
EXPOSE 3000
CMD ["npm", "start"]
```

- [ ] **Step 2: Create Compose file**

Create `compose.yml`:

```yaml
services:
  postgres:
    image: postgres:17
    environment:
      POSTGRES_USER: inquiry
      POSTGRES_PASSWORD: inquiry
      POSTGRES_DB: inquiry
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U inquiry -d inquiry"]
      interval: 5s
      timeout: 5s
      retries: 20

  app:
    build: .
    environment:
      DATABASE_URL: postgres://inquiry:inquiry@postgres:5432/inquiry
      PORT: 3000
      UPLOAD_DIR: /app/uploads
      NODE_ENV: production
    ports:
      - "3000:3000"
    volumes:
      - upload-data:/app/uploads
    depends_on:
      postgres:
        condition: service_healthy

volumes:
  postgres-data:
  upload-data:
```

- [ ] **Step 3: Verify Compose build**

Run:

```bash
docker compose build
```

Expected:

- Images build successfully.

- [ ] **Step 4: Start Compose**

Run:

```bash
docker compose up -d
```

Expected:

- `postgres` healthy.
- `app` running.
- `http://localhost:3000` responds.

- [ ] **Step 5: Smoke check API**

Run:

```bash
curl -fsS http://localhost:3000/api/users
```

Expected:

- JSON with seeded users.

- [ ] **Step 6: Commit**

```bash
git add Dockerfile compose.yml .env.example package.json
git commit -m "feat: add Docker Compose runtime"
```

### Task 7: Add Front-End API Client and Type Mapping

**Files:**
- Create: `src/api/client.ts`
- Modify: `src/domain/types.ts`
- Delete: `src/domain/ticketService.ts`
- Delete: `src/domain/ticketService.test.ts`

- [ ] **Step 1: Update front-end domain types**

Modify `src/domain/types.ts`:

```ts
export type Role = "requester" | "agent";

export type TicketStatus = "New" | "In Progress" | "Waiting for User" | "Done";

export type User = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: Role;
};

export type Attachment = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
};

export type Message = {
  id: string;
  sender: User;
  body: string;
  createdAt: string;
  attachments: Attachment[];
};

export type TicketSummary = {
  id: string;
  requestNumber: string;
  title: string;
  status: TicketStatus;
  requester: User;
  assignee: User | null;
  updatedAt: string;
  unread: boolean;
};

export type TicketDetail = TicketSummary & {
  createdAt: string;
  messages: Message[];
};
```

- [ ] **Step 2: Remove obsolete front-end mutation helpers**

Delete these files:

```bash
rm src/domain/ticketService.ts src/domain/ticketService.test.ts
```

Reason:

- Ticket creation, assignment, status changes, message creation, and read state now belong to the Hono API and PostgreSQL service layer.
- Title generation and request number generation are covered by `server/domain/title.test.ts` and `server/domain/requestNumber.test.ts`.

- [ ] **Step 3: Create API client**

Create `src/api/client.ts`:

```ts
import type { TicketDetail, TicketStatus, TicketSummary, User } from "../domain/types";

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(body.error ?? response.statusText);
  }
  return response.json() as Promise<T>;
}

export async function fetchUsers() {
  return parseJson<{ users: User[] }>(await fetch("/api/users"));
}

export async function fetchTickets(input: { viewerId: string; scope: "mine" | "all" }) {
  const params = new URLSearchParams({ viewerId: input.viewerId, scope: input.scope });
  return parseJson<{ tickets: TicketSummary[] }>(await fetch(`/api/tickets?${params}`));
}

export async function fetchTicketDetail(input: { ticketId: string; viewerId: string }) {
  const params = new URLSearchParams({ viewerId: input.viewerId });
  return parseJson<{ ticket: TicketDetail }>(await fetch(`/api/tickets/${input.ticketId}?${params}`));
}

export async function createTicket(input: { requesterId: string; body: string; files: File[] }) {
  const form = new FormData();
  form.set("requesterId", input.requesterId);
  form.set("body", input.body);
  input.files.forEach((file) => form.append("attachments", file));
  return parseJson<{ ticket: TicketDetail }>(
    await fetch("/api/tickets", { method: "POST", body: form }),
  );
}

export async function createMessage(input: { ticketId: string; senderId: string; body: string; files: File[] }) {
  const form = new FormData();
  form.set("senderId", input.senderId);
  form.set("body", input.body);
  input.files.forEach((file) => form.append("attachments", file));
  return parseJson<{ ticket: TicketDetail }>(
    await fetch(`/api/tickets/${input.ticketId}/messages`, { method: "POST", body: form }),
  );
}

export async function updateTicket(input: {
  ticketId: string;
  assigneeId?: string | null;
  status?: TicketStatus;
}) {
  return parseJson<{ ticket: unknown }>(
    await fetch(`/api/tickets/${input.ticketId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ assigneeId: input.assigneeId, status: input.status }),
    }),
  );
}
```

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm test
npm run build
```

Expected:

- Tests pass.
- Build passes.

- [ ] **Step 5: Commit**

```bash
git add src/api src/domain
git commit -m "feat: add front-end API client"
```

### Task 8: Rewire React App to API-Backed Data

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/AppShell.tsx`
- Modify: `src/components/UserHome.tsx`
- Modify: `src/components/UserTickets.tsx`
- Modify: `src/components/TicketDetail.tsx`
- Modify: `src/components/InfraConsole.tsx`
- Modify: `src/components/StatusBadge.tsx`
- Delete: `src/domain/fixtures.ts`

- [ ] **Step 1: Update user role labels**

In `src/components/AppShell.tsx`, replace `infra` role assumptions with `agent`, and rename the nav item:

- `インフラコンソール` remains visible text.
- Internal role uses `agent`.
- `Jira運用案` nav item will be replaced in Task 9.

- [ ] **Step 2: Update UserHome to pass real files**

Modify `UserHome` so `onSubmit` receives `File[]` instead of front-end attachment metadata:

```ts
type UserHomeProps = {
  currentUser: User;
  recentTickets: TicketSummary[];
  onSubmit: (body: string, files: File[]) => void;
  onOpenTicket: (ticketId: string) => void;
};
```

Keep selected file preview using `File.name`, `File.size`, and `File.type`.

- [ ] **Step 3: Update TicketDetail for API detail model**

Modify `TicketDetail`:

- Accept `TicketDetail` from `src/domain/types`.
- Render `ticket.requestNumber`.
- Render `message.sender.name`.
- Render `message.attachments` as download links using `attachment.downloadUrl`.
- Reply form supports selecting multiple files and calls `onReply(ticket.id, body, files)`.

- [ ] **Step 4: Update App to fetch users and tickets**

Replace local seed state in `src/App.tsx` with API-backed state:

```ts
const [users, setUsers] = useState<User[]>([]);
const [currentUserId, setCurrentUserId] = useState("");
const [ticketSummaries, setTicketSummaries] = useState<TicketSummary[]>([]);
const [selectedTicket, setSelectedTicket] = useState<TicketDetail | null>(null);
const [error, setError] = useState("");
```

Add effects/helpers:

- `loadUsers()`
- `loadTickets(scope)`
- `loadTicketDetail(ticketId)`
- `handleSubmitInquiry(body, files)` calls API `createTicket`
- `replyToTicket(ticketId, body, files)` calls API `createMessage`
- `assignSelectedTicket` and `changeSelectedStatus` call API `updateTicket`, then refetch list/detail

Use `role === "agent"` for infrastructure scope.

Delete `src/domain/fixtures.ts` in this task. Seed data is now provided by `server/db/seed.ts` and loaded through `GET /api/users` and `GET /api/tickets`.

- [ ] **Step 5: Update UserTickets and InfraConsole props**

Update `UserTickets` to accept `TicketSummary[]`.

Update `InfraConsole` to accept:

```ts
tickets: TicketSummary[];
selectedTicket: TicketDetail | null;
operators: User[];
```

Use `ticket.requestNumber`, `ticket.requester`, `ticket.assignee`, and `ticket.updatedAt`.

- [ ] **Step 6: Run tests and build**

Run:

```bash
npm run build
npm test
```

Expected:

- Build passes.
- Tests pass.

- [ ] **Step 7: Commit**

```bash
git add src
git commit -m "feat: connect UI to inquiry API"
```

### Task 9: Replace Jira Alternative with Architecture View

**Files:**
- Delete: `src/components/JiraAlternative.tsx`
- Create: `src/components/SystemArchitecture.tsx`
- Modify: `src/App.tsx`
- Modify: `src/components/AppShell.tsx`
- Modify: `src/styles.css`
- Modify: `tests/demo-flow.spec.ts`

- [ ] **Step 1: Create SystemArchitecture component**

Create `src/components/SystemArchitecture.tsx`:

```tsx
export function SystemArchitecture() {
  return (
    <section className="panel">
      <p className="eyebrow">Architecture</p>
      <h2>構成と将来拡張</h2>
      <div className="comparison-grid">
        <article className="comparison-card recommended">
          <p className="eyebrow">Local demo</p>
          <h3>Docker Composeで完結</h3>
          <ul>
            <li>Hono APIがReact画面とREST APIを同じURLで提供</li>
            <li>PostgreSQLに問い合わせ、会話、担当者、既読状態を保存</li>
            <li>添付ファイルはローカルvolumeに保存</li>
            <li><code>docker compose up --build</code> で起動</li>
          </ul>
        </article>
        <article className="comparison-card">
          <p className="eyebrow">Future</p>
          <h3>本番化で差し替える領域</h3>
          <ul>
            <li>ユーザー識別は社内SSOへ接続</li>
            <li>添付保存はAmazon S3へ移行</li>
            <li>通知、監査ログ、検索、権限管理を追加</li>
            <li>運用要件に合わせてバックアップと監視を設計</li>
          </ul>
        </article>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Replace view naming**

In `AppShell` and `App`, replace view key `jira-alternative` with `architecture`.

Visible nav label:

```text
構成と将来拡張
```

Delete `src/components/JiraAlternative.tsx`.

- [ ] **Step 3: Update E2E expectation**

In `tests/demo-flow.spec.ts`, replace:

- `Jira運用案`
- `担当者側の運用範囲比較`

with:

- `構成と将来拡張`

- [ ] **Step 4: Run tests and build**

Run:

```bash
npm run build
npm test
```

Expected:

- Build and tests pass.

- [ ] **Step 5: Commit**

```bash
git add src tests/demo-flow.spec.ts
git commit -m "feat: add architecture and future extension view"
```

### Task 10: Update E2E for Persistence, Upload, and Compose Runtime

**Files:**
- Modify: `playwright.config.ts`
- Modify: `tests/demo-flow.spec.ts`
- Create: `tests/fixtures/error-log.txt`

- [ ] **Step 1: Add upload fixture**

Create `tests/fixtures/error-log.txt`:

```text
VPN connection error screenshot placeholder for local upload demo.
```

- [ ] **Step 2: Update Playwright web server**

For normal local E2E, `playwright.config.ts` must use the built Hono app:

```ts
webServer: {
  command: "npm run build && DATABASE_URL=postgres://inquiry:inquiry@localhost:5432/inquiry UPLOAD_DIR=.tmp/uploads PORT=3000 npm start",
  url: "http://127.0.0.1:3000",
  reuseExistingServer: !process.env.CI,
  timeout: 120_000
}
```

- [ ] **Step 3: Update demo flow**

Modify `tests/demo-flow.spec.ts`:

- Create an inquiry with `tests/fixtures/error-log.txt`.
- Verify `REQ-0002` or the next generated request number appears.
- Reload the page and verify the inquiry remains.
- Switch to agent console.
- Verify queue includes requester, assignee, status, updated time.
- Assign, change status, reply with the fixture file again.
- Switch back to requester.
- Verify reply and attachment link are visible.
- Click one attachment link and assert the response status is 200.
- Navigate to `構成と将来拡張`.

- [ ] **Step 4: Run database-backed E2E**

Ensure PostgreSQL is available. For local testing:

```bash
docker compose up -d postgres
npm run db:migrate
npm run db:seed
npm run e2e
```

Expected:

- Playwright test passes.

- [ ] **Step 5: Commit**

```bash
git add playwright.config.ts tests
git commit -m "test: cover persistent inquiry flow"
```

### Task 11: Final Compose Verification and Documentation

**Files:**
- Create or modify: `README.md`
- Modify only if needed: files touched by earlier tasks.

- [ ] **Step 1: Add README instructions**

Create or update `README.md`:

```md
# Local Inquiry Management Demo

## Start

```bash
docker compose up --build
```

Open http://localhost:3000.

## Persistence

PostgreSQL data is stored in the `postgres-data` Docker volume.
Uploaded files are stored in the `upload-data` Docker volume.

To stop without deleting data:

```bash
docker compose down
```

To reset all local data:

```bash
docker compose down -v
```

## Development Checks

```bash
npm run build
npm test
npm run e2e
```
```

- [ ] **Step 2: Run full verification**

Run:

```bash
npm run build
npm test
docker compose up --build -d
curl -fsS http://localhost:3000/api/users
npm run e2e
```

Expected:

- Build passes.
- Unit/API tests pass.
- Compose starts.
- API returns users.
- E2E passes.

- [ ] **Step 3: Verify persistence manually**

Run:

```bash
docker compose restart app
curl -fsS http://localhost:3000/api/users
```

Expected:

- API still returns seeded users.
- Existing data remains when volumes are preserved.

- [ ] **Step 4: Visual QA**

Use Playwright or browser inspection at:

- Desktop: `1440x900`.
- Mobile: `390x844`.

Verify:

- No horizontal overflow.
- New inquiry form works.
- My inquiries list and detail are reachable.
- Agent console queue and detail fit.
- Architecture view stacks on mobile.
- Attachment links do not overflow.

- [ ] **Step 5: Commit docs/fixes**

```bash
git add README.md
git commit -m "docs: add local demo runbook"
```

Skip commit if no files changed after verification.

## Self-Review

- Spec coverage: The plan covers Docker Compose, Hono, PostgreSQL, Drizzle, migrations, seed, local attachment upload/download, request numbers, user/agent flows, read state, API routes, front-end API connection, architecture/future extension view, and E2E/manual verification.
- Out-of-scope protection: The plan does not add Jira/JSM integration, real SSO, password login, S3/MinIO, notifications, search/filtering, audit logs, admin settings, or production deployment.
- Type consistency: The plan changes front-end `Role` from `infra` to `agent`, database status values to snake_case, and API status values to existing display strings. Mapping functions are explicitly defined.
- Risk note: Task 10's E2E requires PostgreSQL availability. Final verification must include `docker compose up --build`.
