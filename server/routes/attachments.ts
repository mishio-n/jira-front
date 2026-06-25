import { Hono } from "hono";
import type { DbClient } from "../db/client.js";
import { getAttachmentRecord } from "../services/ticketService.js";
import { readAttachmentFile } from "../storage/localStorage.js";

export function createAttachmentsRoute(db: DbClient, uploadDir: string) {
  const route = new Hono();

  route.get("/:attachmentId/download", async (c) => {
    const attachment = await getAttachmentRecord({ db, attachmentId: c.req.param("attachmentId") });
    if (!attachment) {
      return c.json({ error: "attachment not found" }, 404);
    }

    const bytes = await readAttachmentFile({ uploadDir, storedName: attachment.storedName });
    c.header("content-type", attachment.mimeType);
    c.header("content-length", String(bytes.byteLength));
    c.header("content-disposition", `attachment; filename="${encodeURIComponent(attachment.originalName)}"`);
    return c.body(bytes);
  });

  return route;
}

