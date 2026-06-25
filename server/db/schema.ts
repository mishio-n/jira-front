import { relations } from "drizzle-orm";
import {
  bigint,
  index,
  pgEnum,
  pgSequence,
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
export const requestNumberSequence = pgSequence("request_number_seq", { startWith: 1, increment: 1 });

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
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => users.id),
    assigneeId: uuid("assignee_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("tickets_requester_idx").on(table.requesterId),
    index("tickets_assignee_idx").on(table.assigneeId),
    index("tickets_updated_idx").on(table.updatedAt),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => users.id),
    body: text("body").notNull(),
    visibility: messageVisibility("visibility").notNull().default("public"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("messages_ticket_idx").on(table.ticketId)],
);

export const attachments = pgTable(
  "attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    storedName: varchar("stored_name", { length: 255 }).notNull().unique(),
    mimeType: varchar("mime_type", { length: 160 }).notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("attachments_message_idx").on(table.messageId)],
);

export const ticketReads = pgTable(
  "ticket_reads",
  {
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lastReadAt: timestamp("last_read_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.ticketId, table.userId] })],
);

export const usersRelations = relations(users, ({ many }) => ({
  requestedTickets: many(tickets, { relationName: "requester" }),
  assignedTickets: many(tickets, { relationName: "assignee" }),
  messages: many(messages),
  reads: many(ticketReads),
}));

export const ticketsRelations = relations(tickets, ({ many, one }) => ({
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

export const messagesRelations = relations(messages, ({ many, one }) => ({
  ticket: one(tickets, { fields: [messages.ticketId], references: [tickets.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
  attachments: many(attachments),
}));

export const attachmentsRelations = relations(attachments, ({ one }) => ({
  message: one(messages, { fields: [attachments.messageId], references: [messages.id] }),
}));

export const ticketReadsRelations = relations(ticketReads, ({ one }) => ({
  ticket: one(tickets, { fields: [ticketReads.ticketId], references: [tickets.id] }),
  user: one(users, { fields: [ticketReads.userId], references: [users.id] }),
}));
