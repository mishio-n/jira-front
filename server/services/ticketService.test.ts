import { randomUUID } from "node:crypto";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createDb, type DbClient } from "../db/client.js";
import { messages, requestNumberSequence, ticketReads, tickets, users } from "../db/schema.js";
import {
  addMessageRecord,
  computeUnread,
  createTicketRecord,
  mapStatusToDb,
  mapStatusToUi,
  markTicketRead,
  normalizeTicketBody,
} from "./ticketService.js";

describe("ticket service pure helpers", () => {
  it("normalizes non-empty bodies and rejects blank bodies", () => {
    expect(normalizeTicketBody("  VPNに接続できません。  ")).toBe("VPNに接続できません。");
    expect(() => normalizeTicketBody("   ")).toThrow("body is required");
  });

  it("maps database statuses to UI labels", () => {
    expect(mapStatusToUi("new")).toBe("New");
    expect(mapStatusToUi("in_progress")).toBe("In Progress");
    expect(mapStatusToUi("waiting_for_user")).toBe("Waiting for User");
    expect(mapStatusToUi("done")).toBe("Done");
  });

  it("maps UI status labels to database statuses", () => {
    expect(mapStatusToDb("New")).toBe("new");
    expect(mapStatusToDb("In Progress")).toBe("in_progress");
    expect(mapStatusToDb("Waiting for User")).toBe("waiting_for_user");
    expect(mapStatusToDb("Done")).toBe("done");
  });

  it("computes unread from latest message time and read time", () => {
    const latestMessageAt = new Date("2026-06-25T10:00:00Z");

    expect(computeUnread(latestMessageAt, undefined)).toBe(true);
    expect(computeUnread(latestMessageAt, new Date("2026-06-25T09:59:00Z"))).toBe(true);
    expect(computeUnread(latestMessageAt, new Date("2026-06-25T10:01:00Z"))).toBe(false);
  });
});

const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const describeDb = databaseUrl ? describe : describe.skip;

describeDb("ticket service database operations", () => {
  let db: DbClient;
  let pool: ReturnType<typeof createDb>["pool"];

  beforeAll(async () => {
    const created = createDb(databaseUrl);
    db = created.db;
    pool = created.pool;
    await migrate(db, { migrationsFolder: "server/db/migrations" });
  });

  beforeEach(async () => {
    await resetDatabase(db);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("creates a ticket and initial message using the sequence-backed request number", async () => {
    const requester = await createUser(db, "requester");
    await db.execute(sql`select setval(${requestNumberSequence.seqName}::regclass, 41, true)`);
    await db.insert(tickets).values({
      requestNumber: "REQ-9999",
      title: "Existing high request number",
      requesterId: requester.id,
    });

    const { ticket, message } = await createTicketRecord({
      db,
      requesterId: requester.id,
      body: "  VPNに接続できません。\n詳細です  ",
    });

    expect(ticket.requestNumber).toBe("REQ-0042");
    expect(ticket.title).toBe("VPNに接続できません");
    expect(ticket.requesterId).toBe(requester.id);
    expect(message.ticketId).toBe(ticket.id);
    expect(message.senderId).toBe(requester.id);
    expect(message.body).toBe("VPNに接続できません。\n詳細です");

    const persistedMessages = await db.select().from(messages);
    expect(persistedMessages.map((row) => row.body).sort()).toEqual(["VPNに接続できません。\n詳細です"]);
  });

  it("adds a normalized message and updates the ticket timestamp", async () => {
    const requester = await createUser(db, "requester");
    const oldUpdatedAt = new Date("2000-01-01T00:00:00Z");
    const [ticket] = await db
      .insert(tickets)
      .values({
        requestNumber: "REQ-0001",
        title: "VPN issue",
        requesterId: requester.id,
        updatedAt: oldUpdatedAt,
      })
      .returning();

    const message = await addMessageRecord({
      db,
      ticketId: ticket.id,
      senderId: requester.id,
      body: "  追加の詳細です。  ",
    });

    expect(message.body).toBe("追加の詳細です。");

    const [updatedTicket] = await db.select().from(tickets);
    expect(updatedTicket.updatedAt.getTime()).toBeGreaterThan(oldUpdatedAt.getTime());
  });

  it("upserts ticket read timestamps", async () => {
    vi.useFakeTimers();
    try {
      const requester = await createUser(db, "requester");
      const [ticket] = await db
        .insert(tickets)
        .values({
          requestNumber: "REQ-0001",
          title: "VPN issue",
          requesterId: requester.id,
        })
        .returning();

      vi.setSystemTime(new Date("2026-06-25T10:00:00Z"));
      await markTicketRead({ db, ticketId: ticket.id, userId: requester.id });

      vi.setSystemTime(new Date("2026-06-25T10:05:00Z"));
      await markTicketRead({ db, ticketId: ticket.id, userId: requester.id });

      const reads = await db.select().from(ticketReads);
      expect(reads).toHaveLength(1);
      expect(reads[0].ticketId).toBe(ticket.id);
      expect(reads[0].userId).toBe(requester.id);
      expect(reads[0].lastReadAt.toISOString()).toBe("2026-06-25T10:05:00.000Z");
    } finally {
      vi.useRealTimers();
    }
  });
});

async function resetDatabase(db: DbClient) {
  await db.delete(ticketReads);
  await db.delete(messages);
  await db.delete(tickets);
  await db.delete(users);
  await db.execute(sql`select setval(${requestNumberSequence.seqName}::regclass, 1, false)`);
}

async function createUser(db: DbClient, role: typeof users.$inferInsert.role) {
  const [user] = await db
    .insert(users)
    .values({
      name: `Test User ${randomUUID()}`,
      email: `${randomUUID()}@example.test`,
      department: "Test Department",
      role,
    })
    .returning();

  if (!user) {
    throw new Error("Failed to create test user");
  }

  return user;
}
