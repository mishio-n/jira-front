import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createStoredName, saveAttachmentFile, sanitizeFileName } from "./localStorage.js";

let tempDir: string | undefined;

afterEach(async () => {
  if (tempDir) {
    await rm(tempDir, { recursive: true, force: true });
    tempDir = undefined;
  }
});

describe("local attachment storage", () => {
  it("sanitizes unsafe file names", () => {
    expect(sanitizeFileName("../network log.txt")).toBe("network_log.txt");
    expect(sanitizeFileName("")).toBe("attachment");
  });

  it("creates unique stored names while preserving the extension", () => {
    const storedName = createStoredName("network-log.txt");
    expect(storedName).toMatch(/^[0-9a-f-]+\.txt$/u);
  });

  it("saves file bytes to the upload directory", async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "jira-front-upload-"));
    const file = new File(["vpn diagnostics"], "vpn log.txt", { type: "text/plain" });

    const stored = await saveAttachmentFile({ uploadDir: tempDir, file });

    expect(stored.originalName).toBe("vpn_log.txt");
    expect(stored.mimeType).toBe("text/plain");
    expect(stored.sizeBytes).toBe(15);
    await expect(readFile(path.join(tempDir, stored.storedName), "utf8")).resolves.toBe("vpn diagnostics");
  });
});

