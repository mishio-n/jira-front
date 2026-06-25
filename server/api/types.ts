export type ApiUser = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: "requester" | "agent";
};

export type ApiStatus = "New" | "In Progress" | "Waiting for User" | "Done";

export type ApiAttachment = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
};

export type ApiMessage = {
  id: string;
  sender: ApiUser;
  body: string;
  createdAt: string;
  attachments: ApiAttachment[];
};

export type ApiTicketSummary = {
  id: string;
  requestNumber: string;
  title: string;
  status: ApiStatus;
  requester: ApiUser;
  assignee: ApiUser | null;
  updatedAt: string;
  unread: boolean;
};

export type ApiTicketDetail = ApiTicketSummary & {
  createdAt: string;
  messages: ApiMessage[];
};
