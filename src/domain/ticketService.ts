import type { Attachment, Role, Ticket, TicketStatus, User } from "./types";

const trailingTitleCharacters = /[。.!！?？、,\s]+$/u;

export function generateTicketTitle(body: string): string {
  const firstLine = body.trim().split(/\r?\n/u)[0] ?? "";
  const title = firstLine.replace(trailingTitleCharacters, "").slice(0, 32).replace(trailingTitleCharacters, "");

  return title || "新しい問い合わせ";
}

export function createTicket(input: {
  body: string;
  requester: User;
  nextNumber: number;
  attachments: Attachment[];
  now: string;
}): Ticket {
  const id = `ticket-${input.nextNumber}`;
  const trimmedBody = input.body.trim();

  return {
    id,
    key: `INFRA-${input.nextNumber}`,
    title: generateTicketTitle(trimmedBody),
    body: trimmedBody,
    status: "New",
    requesterId: input.requester.id,
    createdAt: input.now,
    updatedAt: input.now,
    attachments: input.attachments,
    messages: [
      {
        id: `message-${input.nextNumber}-1`,
        ticketId: id,
        senderId: input.requester.id,
        senderRole: "requester",
        body: trimmedBody,
        createdAt: input.now,
      },
    ],
    unreadForRequester: false,
    unreadForInfra: true,
  };
}

export function assignTicket(ticket: Ticket, assigneeId: string, now: string): Ticket {
  return {
    ...ticket,
    assigneeId,
    updatedAt: now,
  };
}

export function changeStatus(ticket: Ticket, status: TicketStatus, now: string): Ticket {
  return {
    ...ticket,
    status,
    updatedAt: now,
  };
}

export function addMessage(input: {
  ticket: Ticket;
  sender: User;
  body: string;
  now: string;
}): Ticket {
  const messageNumber = input.ticket.messages.length + 1;

  return {
    ...input.ticket,
    updatedAt: input.now,
    messages: [
      ...input.ticket.messages,
      {
        id: `message-${input.ticket.id}-${messageNumber}`,
        ticketId: input.ticket.id,
        senderId: input.sender.id,
        senderRole: input.sender.role,
        body: input.body.trim(),
        createdAt: input.now,
      },
    ],
    unreadForRequester: input.sender.role === "infra",
    unreadForInfra: input.sender.role === "requester",
  };
}

export function markRead(ticket: Ticket, role: Role): Ticket {
  if (role === "requester") {
    if (!ticket.unreadForRequester) {
      return ticket;
    }

    return {
      ...ticket,
      unreadForRequester: false,
    };
  }

  if (!ticket.unreadForInfra) {
    return ticket;
  }

  return {
    ...ticket,
    unreadForInfra: false,
  };
}
