import type { Ticket, User } from "./types";

export const requesterUser: User = {
  id: "user-sato",
  name: "佐藤 花子",
  email: "hanako.sato@example.co.jp",
  department: "経理部",
  role: "requester",
};

export const infraUsers: User[] = [
  {
    id: "infra-tanaka",
    name: "田中 一郎",
    email: "ichiro.tanaka@example.co.jp",
    department: "インフラ部",
    role: "infra",
  },
  {
    id: "infra-suzuki",
    name: "鈴木 美咲",
    email: "misaki.suzuki@example.co.jp",
    department: "インフラ部",
    role: "infra",
  },
];

export const seedTickets: Ticket[] = [
  {
    id: "ticket-1022",
    key: "INFRA-1022",
    title: "社内Wi-Fiが断続的に切断されます",
    body: "会議室Aで社内Wi-Fiが断続的に切断されます。",
    status: "In Progress",
    requesterId: requesterUser.id,
    assigneeId: infraUsers[1].id,
    createdAt: "2026-06-24T08:10:00.000Z",
    updatedAt: "2026-06-24T08:45:00.000Z",
    attachments: [],
    messages: [
      {
        id: "message-1022-1",
        ticketId: "ticket-1022",
        senderId: requesterUser.id,
        senderRole: "requester",
        body: "会議室Aで社内Wi-Fiが断続的に切断されます。",
        createdAt: "2026-06-24T08:10:00.000Z",
      },
      {
        id: "message-1022-2",
        ticketId: "ticket-1022",
        senderId: infraUsers[1].id,
        senderRole: "infra",
        body: "アクセスポイントのログを確認しています。",
        createdAt: "2026-06-24T08:45:00.000Z",
      },
    ],
    unreadForRequester: true,
    unreadForInfra: false,
  },
];
