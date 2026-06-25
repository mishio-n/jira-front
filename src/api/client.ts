import type { Attachment, Message, Role, Ticket, TicketStatus, User } from "../domain/types";

type ApiUser = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: "requester" | "agent";
};

type ApiAttachment = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
};

type ApiMessage = {
  id: string;
  sender: ApiUser;
  body: string;
  createdAt: string;
  attachments: ApiAttachment[];
};

type ApiTicketSummary = {
  id: string;
  requestNumber: string;
  title: string;
  status: TicketStatus;
  requester: ApiUser;
  assignee: ApiUser | null;
  updatedAt: string;
  unread: boolean;
};

type ApiTicketDetail = ApiTicketSummary & {
  createdAt: string;
  messages: ApiMessage[];
};

export async function fetchUsers() {
  const users = await request<ApiUser[]>("/api/users");
  return users.map(mapUser);
}

export async function fetchTickets(input: { viewerId: string; scope: "mine" | "all"; viewerRole: Role }) {
  const params = new URLSearchParams({ viewerId: input.viewerId, scope: input.scope });
  const tickets = await request<ApiTicketSummary[]>(`/api/tickets?${params}`);
  return tickets.map((ticket) => mapTicketSummary(ticket, input.viewerRole));
}

export async function fetchTicketDetail(input: { ticketId: string; viewerId: string; viewerRole: Role }) {
  const params = new URLSearchParams({ viewerId: input.viewerId });
  const ticket = await request<ApiTicketDetail>(`/api/tickets/${input.ticketId}?${params}`);
  return mapTicketDetail(ticket, input.viewerRole);
}

export async function createTicket(input: { requesterId: string; body: string; attachments: File[] }) {
  const form = new FormData();
  form.set("requesterId", input.requesterId);
  form.set("body", input.body);
  input.attachments.forEach((file) => form.append("attachments", file));

  const ticket = await request<ApiTicketDetail>("/api/tickets", { method: "POST", body: form });
  return mapTicketDetail(ticket, "requester");
}

export async function addMessage(input: {
  ticketId: string;
  senderId: string;
  senderRole: Role;
  body: string;
  attachments: File[];
}) {
  const form = new FormData();
  form.set("senderId", input.senderId);
  form.set("body", input.body);
  input.attachments.forEach((file) => form.append("attachments", file));

  const ticket = await request<ApiTicketDetail>(`/api/tickets/${input.ticketId}/messages`, {
    method: "POST",
    body: form,
  });
  return mapTicketDetail(ticket, input.senderRole);
}

export async function updateTicket(input: {
  ticketId: string;
  viewerId: string;
  viewerRole: Role;
  assigneeId?: string | null;
  status?: TicketStatus;
}) {
  const params = new URLSearchParams({ viewerId: input.viewerId });
  const ticket = await request<ApiTicketDetail>(`/api/tickets/${input.ticketId}?${params}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ assigneeId: input.assigneeId, status: input.status }),
  });
  return mapTicketDetail(ticket, input.viewerRole);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function mapUser(user: ApiUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    department: user.department,
    role: user.role === "agent" ? "infra" : "requester",
  };
}

function mapAttachment(attachment: ApiAttachment): Attachment {
  return {
    id: attachment.id,
    name: attachment.originalName,
    size: attachment.sizeBytes,
    type: attachment.mimeType,
    downloadUrl: attachment.downloadUrl,
  };
}

function mapMessage(message: ApiMessage): Message {
  return {
    id: message.id,
    ticketId: "",
    senderId: message.sender.id,
    senderName: message.sender.name,
    senderRole: message.sender.role === "agent" ? "infra" : "requester",
    body: message.body,
    createdAt: message.createdAt,
    attachments: message.attachments.map(mapAttachment),
  };
}

function mapTicketSummary(ticket: ApiTicketSummary, viewerRole: Role): Ticket {
  return {
    id: ticket.id,
    key: ticket.requestNumber,
    title: ticket.title,
    body: "",
    status: ticket.status,
    requesterId: ticket.requester.id,
    requesterName: ticket.requester.name,
    assigneeId: ticket.assignee?.id,
    assigneeName: ticket.assignee?.name,
    createdAt: ticket.updatedAt,
    updatedAt: ticket.updatedAt,
    attachments: [],
    messages: [],
    unreadForRequester: viewerRole === "requester" ? ticket.unread : false,
    unreadForInfra: viewerRole === "infra" ? ticket.unread : false,
  };
}

function mapTicketDetail(ticket: ApiTicketDetail, viewerRole: Role): Ticket {
  const messages = ticket.messages.map((message) => ({ ...mapMessage(message), ticketId: ticket.id }));
  const firstMessage = messages[0];
  return {
    ...mapTicketSummary(ticket, viewerRole),
    body: firstMessage?.body ?? "",
    createdAt: ticket.createdAt,
    attachments: firstMessage?.attachments ?? [],
    messages,
  };
}
