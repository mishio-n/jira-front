import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type StoredAttachment = {
  originalName: string;
  storedName: string;
  mimeType: string;
  sizeBytes: number;
};

export function sanitizeFileName(name: string) {
  const baseName = path.basename(name).replace(/[^\w.\-]+/g, "_");
  return baseName || "attachment";
}

export function createStoredName(originalName: string) {
  const extension = path.extname(originalName);
  return `${randomUUID()}${extension}`;
}

export async function saveAttachmentFile(input: { uploadDir: string; file: File }): Promise<StoredAttachment> {
  await mkdir(input.uploadDir, { recursive: true });

  const originalName = sanitizeFileName(input.file.name);
  const storedName = createStoredName(originalName);
  const bytes = Buffer.from(await input.file.arrayBuffer());
  await writeFile(path.join(input.uploadDir, storedName), bytes);

  return {
    originalName,
    storedName,
    mimeType: input.file.type || "application/octet-stream",
    sizeBytes: bytes.byteLength,
  };
}

export async function readAttachmentFile(input: { uploadDir: string; storedName: string }) {
  return readFile(path.join(input.uploadDir, path.basename(input.storedName)));
}

