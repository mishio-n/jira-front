import { describe, expect, it } from "vitest";
import { infraUsers, requesterUser } from "./fixtures";
import {
  addMessage,
  assignTicket,
  changeStatus,
  createTicket,
  generateTicketTitle,
  markRead,
} from "./ticketService";

describe("ticketService", () => {
  it("generates a concise title from the first line and trims punctuation", () => {
    expect(generateTicketTitle("VPNに接続できず、経費精算システムに入れません。\n至急確認したいです")).toBe(
      "VPNに接続できず、経費精算システムに入れません",
    );
    expect(generateTicketTitle("Cannot access payroll system!!!   ")).toBe(
      "Cannot access payroll system",
    );
    expect(generateTicketTitle("ネットワーク接続が非常に不安定で、オンライン会議中に何度も切断されます。")).toBe(
      "ネットワーク接続が非常に不安定で、オンライン会議中に何度も切断さ",
    );
    expect(generateTicketTitle("   。！？   ")).toBe("新しい問い合わせ");
  });

  it("creates a new ticket with a Jira-like key and initial requester message", () => {
    const ticket = createTicket({
      body: "  社外からVPNに接続できません。  ",
      requester: requesterUser,
      nextNumber: 1024,
      attachments: [{ id: "att-1", name: "error.png", size: 2048, type: "image/png" }],
      now: "2026-06-24T09:00:00.000Z",
    });

    expect(ticket).toMatchObject({
      id: "ticket-1024",
      key: "INFRA-1024",
      title: "社外からVPNに接続できません",
      body: "社外からVPNに接続できません。",
      status: "New",
      requesterId: requesterUser.id,
      createdAt: "2026-06-24T09:00:00.000Z",
      updatedAt: "2026-06-24T09:00:00.000Z",
      unreadForRequester: false,
      unreadForInfra: true,
    });
    expect(ticket.attachments).toEqual([
      { id: "att-1", name: "error.png", size: 2048, type: "image/png" },
    ]);
    expect(ticket.messages).toEqual([
      {
        id: "message-1024-1",
        ticketId: "ticket-1024",
        senderId: requesterUser.id,
        senderRole: "requester",
        body: "社外からVPNに接続できません。",
        createdAt: "2026-06-24T09:00:00.000Z",
      },
    ]);
  });

  it("assigns and changes ticket status without mutating the original ticket", () => {
    const ticket = createTicket({
      body: "PCが起動しません。",
      requester: requesterUser,
      nextNumber: 1025,
      attachments: [],
      now: "2026-06-24T09:00:00.000Z",
    });

    const assigned = assignTicket(ticket, infraUsers[0].id, "2026-06-24T09:05:00.000Z");
    const changed = changeStatus(assigned, "In Progress", "2026-06-24T09:06:00.000Z");

    expect(ticket.assigneeId).toBeUndefined();
    expect(ticket.status).toBe("New");
    expect(ticket.updatedAt).toBe("2026-06-24T09:00:00.000Z");
    expect(assigned).toMatchObject({
      assigneeId: infraUsers[0].id,
      status: "New",
      updatedAt: "2026-06-24T09:05:00.000Z",
    });
    expect(changed).toMatchObject({
      assigneeId: infraUsers[0].id,
      status: "In Progress",
      updatedAt: "2026-06-24T09:06:00.000Z",
    });
  });

  it("adds requester and infrastructure messages with unread flags", () => {
    const ticket = createTicket({
      body: "VPNに接続できません。",
      requester: requesterUser,
      nextNumber: 1026,
      attachments: [],
      now: "2026-06-24T09:00:00.000Z",
    });

    const infraReply = addMessage({
      ticket,
      sender: infraUsers[0],
      body: "  証明書の期限を確認してください。  ",
      now: "2026-06-24T09:10:00.000Z",
    });
    const requesterReply = addMessage({
      ticket: infraReply,
      sender: requesterUser,
      body: "期限は切れていませんでした。",
      now: "2026-06-24T09:20:00.000Z",
    });

    expect(ticket.messages).toHaveLength(1);
    expect(infraReply.messages[infraReply.messages.length - 1]).toMatchObject({
      id: "message-ticket-1026-2",
      senderId: infraUsers[0].id,
      senderRole: "infra",
      body: "証明書の期限を確認してください。",
      createdAt: "2026-06-24T09:10:00.000Z",
    });
    expect(infraReply.unreadForRequester).toBe(true);
    expect(infraReply.unreadForInfra).toBe(false);
    expect(requesterReply.messages[requesterReply.messages.length - 1]).toMatchObject({
      id: "message-ticket-1026-3",
      senderId: requesterUser.id,
      senderRole: "requester",
      body: "期限は切れていませんでした。",
    });
    expect(requesterReply.unreadForRequester).toBe(false);
    expect(requesterReply.unreadForInfra).toBe(true);
  });

  it("clears only the unread flag for the role that reads a ticket", () => {
    const ticket = createTicket({
      body: "VPNに接続できません。",
      requester: requesterUser,
      nextNumber: 1027,
      attachments: [],
      now: "2026-06-24T09:00:00.000Z",
    });
    const unreadForRequester = addMessage({
      ticket,
      sender: infraUsers[0],
      body: "証明書を更新しました。",
      now: "2026-06-24T09:10:00.000Z",
    });
    const unreadForBoth = {
      ...unreadForRequester,
      unreadForInfra: true,
    };

    const readByRequester = markRead(unreadForBoth, "requester");
    const readByInfra = markRead(unreadForBoth, "infra");

    expect(readByRequester).toMatchObject({
      unreadForRequester: false,
      unreadForInfra: true,
    });
    expect(readByInfra).toMatchObject({
      unreadForRequester: true,
      unreadForInfra: false,
    });
    expect(unreadForBoth).toMatchObject({
      unreadForRequester: true,
      unreadForInfra: true,
    });
  });
});
