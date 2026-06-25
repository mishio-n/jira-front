import { eq } from "drizzle-orm";
import { createDb } from "./client.js";
import { messages, tickets, users } from "./schema.js";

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
    const assignee = createdUsers.find((user) => user.email === "misaki.suzuki@example.co.jp");

    if (!requester || !assignee) {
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
          assigneeId: assignee.id,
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
          senderId: assignee.id,
          body: "アクセスポイントのログを確認しています。",
        },
      ]);
    }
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
