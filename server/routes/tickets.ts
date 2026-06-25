import { Hono } from "hono";
import type { ApiStatus } from "../api/types.js";
import type { DbClient } from "../db/client.js";
import {
  addAttachmentRecords,
  addMessageRecord,
  createTicketRecord,
  getTicketDetail,
  listTicketSummaries,
  markTicketRead,
  updateTicketAssignment,
  updateTicketStatus,
} from "../services/ticketService.js";
import { saveAttachmentFile } from "../storage/localStorage.js";

type TicketRouteOptions = {
  db: DbClient;
  uploadDir: string;
};

export function createTicketsRoute({ db, uploadDir }: TicketRouteOptions) {
  const route = new Hono();

  route.get("/", async (c) => {
    const viewerId = c.req.query("viewerId");
    const scope = c.req.query("scope") === "all" ? "all" : "mine";

    if (!viewerId) {
      return c.json({ error: "viewerId is required" }, 400);
    }

    return c.json(await listTicketSummaries({ db, viewerId, scope }));
  });

  route.post("/", async (c) => {
    const body = await c.req.parseBody({ all: true });
    const requesterId = stringValue(body.requesterId);
    const inquiryBody = stringValue(body.body);

    if (!requesterId || !inquiryBody) {
      return c.json({ error: "requesterId and body are required" }, 400);
    }

    const created = await createTicketRecord({ db, requesterId, body: inquiryBody });
    const savedFiles = await saveFiles(uploadDir, filesValue(body.attachments));
    await addAttachmentRecords(db, { messageId: created.message.id, files: savedFiles });

    return c.json(await getTicketDetail({ db, ticketId: created.ticket.id, viewerId: requesterId }), 201);
  });

  route.get("/:ticketId", async (c) => {
    const viewerId = c.req.query("viewerId");
    if (!viewerId) {
      return c.json({ error: "viewerId is required" }, 400);
    }

    const detail = await getTicketDetail({ db, ticketId: c.req.param("ticketId"), viewerId });
    if (!detail) {
      return c.json({ error: "ticket not found" }, 404);
    }

    return c.json(detail);
  });

  route.post("/:ticketId/messages", async (c) => {
    const body = await c.req.parseBody({ all: true });
    const senderId = stringValue(body.senderId);
    const messageBody = stringValue(body.body);

    if (!senderId || !messageBody) {
      return c.json({ error: "senderId and body are required" }, 400);
    }

    const message = await addMessageRecord({
      db,
      ticketId: c.req.param("ticketId"),
      senderId,
      body: messageBody,
    });
    const savedFiles = await saveFiles(uploadDir, filesValue(body.attachments));
    await addAttachmentRecords(db, { messageId: message.id, files: savedFiles });

    return c.json(await getTicketDetail({ db, ticketId: c.req.param("ticketId"), viewerId: senderId }), 201);
  });

  route.patch("/:ticketId", async (c) => {
    const body = await c.req.json<Partial<{ assigneeId: string | null; status: ApiStatus }>>();
    if ("assigneeId" in body) {
      await updateTicketAssignment({
        db,
        ticketId: c.req.param("ticketId"),
        assigneeId: body.assigneeId || null,
      });
    }
    if (body.status) {
      await updateTicketStatus({ db, ticketId: c.req.param("ticketId"), status: body.status });
    }

    const viewerId = c.req.query("viewerId");
    if (viewerId) {
      return c.json(await getTicketDetail({ db, ticketId: c.req.param("ticketId"), viewerId }));
    }

    return c.json({ ok: true });
  });

  route.post("/:ticketId/read", async (c) => {
    const body = await c.req.json<{ userId?: string }>();
    if (!body.userId) {
      return c.json({ error: "userId is required" }, 400);
    }
    await markTicketRead({ db, ticketId: c.req.param("ticketId"), userId: body.userId });
    return c.json({ ok: true });
  });

  return route;
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

function filesValue(value: unknown) {
  if (!value) {
    return [];
  }
  return (Array.isArray(value) ? value : [value]).filter((item): item is File => item instanceof File);
}

async function saveFiles(uploadDir: string, files: File[]) {
  return Promise.all(files.map((file) => saveAttachmentFile({ uploadDir, file })));
}

