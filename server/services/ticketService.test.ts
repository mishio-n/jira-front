import { randomUUID } from "node:crypto";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDb, type DbClient } from "../db/client.js";
import { attachments, messages, requestNumberSequence, ticketReads, tickets, users } from "../db/schema.js";
import {
  addMessageRecord,
  computeUnread,
  createTicketRecord,
  getTicketDetail,
  listTicketSummaries,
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

  it("rolls back ticket creation if the initial message insert fails", async () => {
    const requester = await createUser(db, "requester");
    await db.execute(sql`
      create or replace function fail_message_insert()
      returns trigger
      language plpgsql
      as $$
      begin
        raise exception 'forced message insert failure';
      end;
      $$
    `);
    await db.execute(sql`
      create trigger fail_message_insert_trigger
      before insert on messages
      for each row execute function fail_message_insert()
    `);

    try {
      await expect(
        createTicketRecord({
          db,
          requesterId: requester.id,
          body: "Initial body",
        }),
      ).rejects.toThrow("forced message insert failure");
    } finally {
      await db.execute(sql`drop trigger if exists fail_message_insert_trigger on messages`);
      await db.execute(sql`drop function if exists fail_message_insert()`);
    }

    expect(await db.select().from(tickets)).toHaveLength(0);
    expect(await db.select().from(messages)).toHaveLength(0);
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

  it("rolls back message creation if the ticket timestamp update fails", async () => {
    const requester = await createUser(db, "requester");
    const [ticket] = await db
      .insert(tickets)
      .values({
        requestNumber: "REQ-0001",
        title: "VPN issue",
        requesterId: requester.id,
      })
      .returning();
    await db.execute(sql`
      create or replace function fail_ticket_update()
      returns trigger
      language plpgsql
      as $$
      begin
        raise exception 'forced ticket update failure';
      end;
      $$
    `);
    await db.execute(sql`
      create trigger fail_ticket_update_trigger
      before update on tickets
      for each row execute function fail_ticket_update()
    `);

    try {
      await expect(
        addMessageRecord({
          db,
          ticketId: ticket.id,
          senderId: requester.id,
          body: "Reply body",
        }),
      ).rejects.toThrow("forced ticket update failure");
    } finally {
      await db.execute(sql`drop trigger if exists fail_ticket_update_trigger on tickets`);
      await db.execute(sql`drop function if exists fail_ticket_update()`);
    }

    expect(await db.select().from(messages)).toHaveLength(0);
  });

  it("upserts ticket read timestamps", async () => {
    const requester = await createUser(db, "requester");
    const [ticket] = await db
      .insert(tickets)
      .values({
        requestNumber: "REQ-0001",
        title: "VPN issue",
        requesterId: requester.id,
      })
      .returning();
    const oldReadAt = new Date("2026-06-25T10:00:00Z");
    await db.insert(ticketReads).values({
      ticketId: ticket.id,
      userId: requester.id,
      lastReadAt: oldReadAt,
    });

    await markTicketRead({ db, ticketId: ticket.id, userId: requester.id });

    const reads = await db.select().from(ticketReads);
    expect(reads).toHaveLength(1);
    expect(reads[0].ticketId).toBe(ticket.id);
    expect(reads[0].userId).toBe(requester.id);
    expect(reads[0].lastReadAt.getTime()).toBeGreaterThanOrEqual(oldReadAt.getTime());
  });

  it("lists ticket summaries with requester, assignee, and unread state", async () => {
    const requester = await createUser(db, "requester", {
      name: "Requester One",
      email: "requester-one@example.test",
      department: "Finance",
    });
    const otherRequester = await createUser(db, "requester", {
      email: "other-requester@example.test",
    });
    const assignee = await createUser(db, "agent", {
      name: "Agent One",
      email: "agent-one@example.test",
      department: "Infrastructure",
    });
    const [unreadTicket] = await db
      .insert(tickets)
      .values({
        requestNumber: "REQ-0001",
        title: "Unread ticket",
        status: "in_progress",
        requesterId: requester.id,
        assigneeId: assignee.id,
        updatedAt: new Date("2026-06-25T10:00:00Z"),
      })
      .returning();
    await db.insert(messages).values({
      ticketId: unreadTicket.id,
      senderId: assignee.id,
      body: "Latest update",
      createdAt: new Date("2026-06-25T10:00:00Z"),
    });
    await db.insert(ticketReads).values({
      ticketId: unreadTicket.id,
      userId: requester.id,
      lastReadAt: new Date("2026-06-25T09:59:00Z"),
    });

    const [readTicket] = await db
      .insert(tickets)
      .values({
        requestNumber: "REQ-0002",
        title: "Read ticket",
        requesterId: requester.id,
        updatedAt: new Date("2026-06-25T09:00:00Z"),
      })
      .returning();
    await db.insert(messages).values({
      ticketId: readTicket.id,
      senderId: requester.id,
      body: "Older update",
      createdAt: new Date("2026-06-25T09:00:00Z"),
    });
    await db.insert(ticketReads).values({
      ticketId: readTicket.id,
      userId: requester.id,
      lastReadAt: new Date("2026-06-25T09:01:00Z"),
    });

    await db.insert(tickets).values({
      requestNumber: "REQ-0003",
      title: "Other requester ticket",
      requesterId: otherRequester.id,
      updatedAt: new Date("2026-06-25T11:00:00Z"),
    });

    const summaries = await listTicketSummaries({ db, viewerId: requester.id, scope: "mine" });

    expect(summaries.map((summary) => summary.requestNumber)).toEqual(["REQ-0001", "REQ-0002"]);
    expect(summaries[0]).toMatchObject({
      requestNumber: "REQ-0001",
      title: "Unread ticket",
      status: "In Progress",
      unread: true,
      requester: {
        id: requester.id,
        name: "Requester One",
        email: "requester-one@example.test",
        department: "Finance",
        role: "requester",
      },
      assignee: {
        id: assignee.id,
        name: "Agent One",
        email: "agent-one@example.test",
        department: "Infrastructure",
        role: "agent",
      },
    });
    expect(summaries[1]).toMatchObject({
      requestNumber: "REQ-0002",
      unread: false,
      assignee: null,
    });
  });

  it("gets ticket detail with ordered messages, attachments, and read marking", async () => {
    const requester = await createUser(db, "requester", {
      name: "Requester One",
      email: "requester-one@example.test",
    });
    const assignee = await createUser(db, "agent", {
      name: "Agent One",
      email: "agent-one@example.test",
    });
    const [ticket] = await db
      .insert(tickets)
      .values({
        requestNumber: "REQ-0001",
        title: "Detail ticket",
        status: "waiting_for_user",
        requesterId: requester.id,
        assigneeId: assignee.id,
        createdAt: new Date("2026-06-25T08:00:00Z"),
        updatedAt: new Date("2026-06-25T10:00:00Z"),
      })
      .returning();
    const [laterMessage] = await db
      .insert(messages)
      .values({
        ticketId: ticket.id,
        senderId: assignee.id,
        body: "Second message",
        createdAt: new Date("2026-06-25T10:00:00Z"),
      })
      .returning();
    const [earlierMessage] = await db
      .insert(messages)
      .values({
        ticketId: ticket.id,
        senderId: requester.id,
        body: "First message",
        createdAt: new Date("2026-06-25T09:00:00Z"),
      })
      .returning();
    const [attachment] = await db
      .insert(attachments)
      .values({
        messageId: earlierMessage.id,
        originalName: "network-log.txt",
        storedName: "stored-network-log.txt",
        mimeType: "text/plain",
        sizeBytes: 123,
      })
      .returning();

    const detail = await getTicketDetail({ db, ticketId: ticket.id, viewerId: requester.id });

    expect(detail).toMatchObject({
      id: ticket.id,
      requestNumber: "REQ-0001",
      title: "Detail ticket",
      status: "Waiting for User",
      unread: false,
      requester: {
        id: requester.id,
        name: "Requester One",
        role: "requester",
      },
      assignee: {
        id: assignee.id,
        name: "Agent One",
        role: "agent",
      },
    });
    expect(detail?.createdAt).toBe("2026-06-25T08:00:00.000Z");
    expect(detail?.updatedAt).toBe("2026-06-25T10:00:00.000Z");
    expect(detail?.messages.map((message) => message.body)).toEqual(["First message", "Second message"]);
    expect(detail?.messages[0].sender).toMatchObject({ id: requester.id, name: "Requester One" });
    expect(detail?.messages[0].attachments).toEqual([
      {
        id: attachment.id,
        originalName: "network-log.txt",
        mimeType: "text/plain",
        sizeBytes: 123,
        downloadUrl: `/api/attachments/${attachment.id}/download`,
      },
    ]);
    expect(detail?.messages[1]).toMatchObject({
      id: laterMessage.id,
      attachments: [],
    });

    const reads = await db.select().from(ticketReads);
    expect(reads).toHaveLength(1);
    expect(reads[0]).toMatchObject({ ticketId: ticket.id, userId: requester.id });
  });
});

async function resetDatabase(db: DbClient) {
  await db.execute(sql`drop trigger if exists fail_message_insert_trigger on messages`);
  await db.execute(sql`drop function if exists fail_message_insert()`);
  await db.execute(sql`drop trigger if exists fail_ticket_update_trigger on tickets`);
  await db.execute(sql`drop function if exists fail_ticket_update()`);
  await db.delete(ticketReads);
  await db.delete(messages);
  await db.delete(tickets);
  await db.delete(users);
  await db.execute(sql`select setval(${requestNumberSequence.seqName}::regclass, 1, false)`);
}

async function createUser(
  db: DbClient,
  role: typeof users.$inferInsert.role,
  overrides: Partial<typeof users.$inferInsert> = {},
) {
  const [user] = await db
    .insert(users)
    .values({
      name: `Test User ${randomUUID()}`,
      email: `${randomUUID()}@example.test`,
      department: "Test Department",
      role,
      ...overrides,
    })
    .returning();

  if (!user) {
    throw new Error("Failed to create test user");
  }

  return user;
}
