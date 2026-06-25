import { asc, desc, eq } from "drizzle-orm";
import type { ApiStatus, ApiTicketDetail, ApiTicketSummary, ApiUser } from "../api/types.js";
import { allocateRequestNumber, type DbClient } from "../db/client.js";
import { attachments, messages, ticketReads, tickets, users } from "../db/schema.js";
import { generateTitle } from "../domain/title.js";

export type DbStatus = "new" | "in_progress" | "waiting_for_user" | "done";
type DbTransaction = Parameters<Parameters<DbClient["transaction"]>[0]>[0];
export type TicketServiceDb = DbClient | DbTransaction;

export function normalizeTicketBody(body: string) {
  const normalized = body.trim();
  if (!normalized) {
    throw new Error("body is required");
  }
  return normalized;
}

export function mapStatusToUi(status: DbStatus): ApiStatus {
  const statusMap: Record<DbStatus, ApiStatus> = {
    new: "New",
    in_progress: "In Progress",
    waiting_for_user: "Waiting for User",
    done: "Done",
  };

  return statusMap[status];
}

export function mapStatusToDb(status: ApiStatus): DbStatus {
  const statusMap: Record<ApiStatus, DbStatus> = {
    New: "new",
    "In Progress": "in_progress",
    "Waiting for User": "waiting_for_user",
    Done: "done",
  };

  return statusMap[status];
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

export async function createTicketRecord(input: { db: DbClient; requesterId: string; body: string }) {
  const body = normalizeTicketBody(input.body);
  const requestNumber = await allocateRequestNumber(input.db);

  return input.db.transaction((tx) =>
    createTicketRecordInTransaction({
      db: tx,
      requesterId: input.requesterId,
      body,
      requestNumber,
    }),
  );
}

async function createTicketRecordInTransaction(input: {
  db: DbTransaction;
  requesterId: string;
  body: string;
  requestNumber: string;
}) {
  const [insertedTicket] = await input.db
    .insert(tickets)
    .values({
      requestNumber: input.requestNumber,
      title: generateTitle(input.body),
      requesterId: input.requesterId,
    })
    .returning();
  const ticket = requireReturnedRow(insertedTicket, "ticket");

  const [insertedMessage] = await input.db
    .insert(messages)
    .values({
      ticketId: ticket.id,
      senderId: input.requesterId,
      body: input.body,
    })
    .returning();
  const message = requireReturnedRow(insertedMessage, "message");

  return { ticket, message };
}

export async function addMessageRecord(input: {
  db: DbClient;
  ticketId: string;
  senderId: string;
  body: string;
}) {
  const body = normalizeTicketBody(input.body);
  const now = new Date();

  return input.db.transaction((tx) =>
    addMessageRecordInTransaction({
      db: tx,
      ticketId: input.ticketId,
      senderId: input.senderId,
      body,
      updatedAt: now,
    }),
  );
}

async function addMessageRecordInTransaction(input: {
  db: DbTransaction;
  ticketId: string;
  senderId: string;
  body: string;
  updatedAt: Date;
}) {
  const [insertedMessage] = await input.db
    .insert(messages)
    .values({
      ticketId: input.ticketId,
      senderId: input.senderId,
      body: input.body,
    })
    .returning();

  await input.db.update(tickets).set({ updatedAt: input.updatedAt }).where(eq(tickets.id, input.ticketId));

  return requireReturnedRow(insertedMessage, "message");
}

export async function addAttachmentRecords(
  db: TicketServiceDb,
  input: {
    messageId: string;
    files: Array<{
      originalName: string;
      storedName: string;
      mimeType: string;
      sizeBytes: number;
    }>;
  },
) {
  if (input.files.length === 0) {
    return [];
  }

  return db
    .insert(attachments)
    .values(input.files.map((file) => ({ messageId: input.messageId, ...file })))
    .returning();
}

export async function markTicketRead(input: { db: TicketServiceDb; ticketId: string; userId: string }) {
  const lastReadAt = new Date();

  await input.db
    .insert(ticketReads)
    .values({
      ticketId: input.ticketId,
      userId: input.userId,
      lastReadAt,
    })
    .onConflictDoUpdate({
      target: [ticketReads.ticketId, ticketReads.userId],
      set: { lastReadAt },
    });
}

export async function updateTicketAssignment(input: { db: TicketServiceDb; ticketId: string; assigneeId: string | null }) {
  const [updatedTicket] = await input.db
    .update(tickets)
    .set({ assigneeId: input.assigneeId, updatedAt: new Date() })
    .where(eq(tickets.id, input.ticketId))
    .returning();

  return requireReturnedRow(updatedTicket, "ticket");
}

export async function updateTicketStatus(input: { db: TicketServiceDb; ticketId: string; status: ApiStatus }) {
  const [updatedTicket] = await input.db
    .update(tickets)
    .set({ status: mapStatusToDb(input.status), updatedAt: new Date() })
    .where(eq(tickets.id, input.ticketId))
    .returning();

  return requireReturnedRow(updatedTicket, "ticket");
}

export async function getAttachmentRecord(input: { db: TicketServiceDb; attachmentId: string }) {
  return input.db.query.attachments.findFirst({
    where: eq(attachments.id, input.attachmentId),
  });
}

export async function listTicketSummaries(input: {
  db: TicketServiceDb;
  viewerId: string;
  scope: "mine" | "all";
}): Promise<ApiTicketSummary[]> {
  const rows = await input.db.query.tickets.findMany({
    with: {
      requester: true,
      assignee: true,
      messages: true,
      reads: true,
    },
    orderBy: [desc(tickets.updatedAt)],
  });

  return rows
    .filter((ticket) => input.scope === "all" || ticket.requesterId === input.viewerId)
    .map((ticket) => {
      const latestMessageAt = ticket.messages
        .map((message) => message.createdAt)
        .sort((left, right) => right.getTime() - left.getTime())[0];
      const read = ticket.reads.find((item) => item.userId === input.viewerId);

      return {
        id: ticket.id,
        requestNumber: ticket.requestNumber,
        title: ticket.title,
        status: mapStatusToUi(ticket.status),
        requester: mapUser(ticket.requester),
        assignee: ticket.assignee ? mapUser(ticket.assignee) : null,
        updatedAt: ticket.updatedAt.toISOString(),
        unread: computeUnread(latestMessageAt, read?.lastReadAt),
      };
    });
}

export async function getTicketDetail(input: {
  db: TicketServiceDb;
  ticketId: string;
  viewerId: string;
}): Promise<ApiTicketDetail | undefined> {
  const ticket = await input.db.query.tickets.findFirst({
    where: eq(tickets.id, input.ticketId),
    with: {
      requester: true,
      assignee: true,
      reads: true,
      messages: {
        with: {
          sender: true,
          attachments: true,
        },
        orderBy: [asc(messages.createdAt)],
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
    requester: mapUser(ticket.requester),
    assignee: ticket.assignee ? mapUser(ticket.assignee) : null,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    unread: false,
    messages: ticket.messages.map((message) => ({
      id: message.id,
      sender: mapUser(message.sender),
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

function mapUser(user: typeof users.$inferSelect): ApiUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    department: user.department,
    role: user.role,
  };
}

function requireReturnedRow<T>(row: T | undefined, entity: string) {
  if (!row) {
    throw new Error(`Failed to create ${entity}`);
  }

  return row;
}
