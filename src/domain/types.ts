export type Role = "requester" | "infra";

export type TicketStatus = "New" | "In Progress" | "Waiting for User" | "Done";

export type MessageRole = Role | "system";

export type User = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: Role;
};

export type Attachment = {
  id: string;
  name: string;
  size: number;
  type: string;
};

export type Message = {
  id: string;
  ticketId: string;
  senderId: string;
  senderRole: MessageRole;
  body: string;
  createdAt: string;
};

export type Ticket = {
  id: string;
  key: string;
  title: string;
  body: string;
  status: TicketStatus;
  requesterId: string;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
  messages: Message[];
  unreadForRequester: boolean;
  unreadForInfra: boolean;
};
