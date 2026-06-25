export type Role = "requester" | "infra";

export type TicketStatus = "New" | "In Progress" | "Waiting for User" | "Done";

export type MessageRole = Role;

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
  downloadUrl?: string;
};

export type Message = {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderRole: MessageRole;
  body: string;
  createdAt: string;
  attachments: Attachment[];
};

export type Ticket = {
  id: string;
  key: string;
  title: string;
  body: string;
  status: TicketStatus;
  requesterId: string;
  requesterName: string;
  assigneeId?: string;
  assigneeName?: string;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
  messages: Message[];
  unreadForRequester: boolean;
  unreadForInfra: boolean;
};
