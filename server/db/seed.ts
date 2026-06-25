import { eq, sql } from "drizzle-orm";
import { createDb } from "./client.js";
import { messages, requestNumberSequence, tickets, users } from "./schema.js";

const seedUsers = [
  { name: "佐藤 花子", email: "hanako.sato@example.co.jp", department: "経理部", role: "requester" as const },
  { name: "田中 一郎", email: "ichiro.tanaka@example.co.jp", department: "インフラ部", role: "agent" as const },
  { name: "鈴木 美咲", email: "misaki.suzuki@example.co.jp", department: "インフラ部", role: "agent" as const },
];

export async function seedDatabase() {
  const { db, pool } = createDb();

  try {
    await db.transaction(async (tx) => {
      const createdUsers: (typeof users.$inferSelect)[] = [];

      for (const seedUser of seedUsers) {
        const [created] = await tx
          .insert(users)
          .values(seedUser)
          .onConflictDoUpdate({
            target: users.email,
            set: {
              name: seedUser.name,
              department: seedUser.department,
              role: seedUser.role,
            },
          })
          .returning();
        createdUsers.push(created);
      }

      const requester = createdUsers.find((user) => user.email === "hanako.sato@example.co.jp");
      const assignee = createdUsers.find((user) => user.email === "misaki.suzuki@example.co.jp");

      if (!requester || !assignee) {
        throw new Error("Seed users were not created");
      }

      const [ticket] = await tx
        .insert(tickets)
        .values({
          requestNumber: "REQ-0001",
          title: "社内Wi-Fiが断続的に切断されます",
          status: "in_progress",
          requesterId: requester.id,
          assigneeId: assignee.id,
        })
        .onConflictDoUpdate({
          target: tickets.requestNumber,
          set: {
            title: "社内Wi-Fiが断続的に切断されます",
            status: "in_progress",
            requesterId: requester.id,
            assigneeId: assignee.id,
          },
        })
        .returning();

      const seedMessages = [
        {
          ticketId: ticket.id,
          senderId: requester.id,
          body: "会議室Aで社内Wi-Fiが断続的に切断されます。",
        },
        {
          ticketId: ticket.id,
          senderId: assignee.id,
          body: "アクセスポイントのログを確認しています。",
        },
      ];

      const existingMessages = await tx
        .select({ senderId: messages.senderId, body: messages.body })
        .from(messages)
        .where(eq(messages.ticketId, ticket.id));

      const missingMessages = seedMessages.filter(
        (seedMessage) =>
          !existingMessages.some(
            (existingMessage) =>
              existingMessage.senderId === seedMessage.senderId && existingMessage.body === seedMessage.body,
          ),
      );

      if (missingMessages.length > 0) {
        await tx.insert(messages).values(missingMessages);
      }

      await tx.execute(sql`
        select setval(
          ${requestNumberSequence.seqName}::regclass,
          greatest(
            (
              select coalesce(max(replace(${tickets.requestNumber}, 'REQ-', '')::integer), 0)
              from ${tickets}
              where ${tickets.requestNumber} ~ '^REQ-[0-9]+$'
            ),
            1
          ),
          true
        )
      `);
    });
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
