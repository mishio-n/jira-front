import { describe, expect, it } from "vitest";
import { computeUnread, mapStatusToUi, normalizeTicketBody } from "./ticketService.js";

describe("ticket service pure helpers", () => {
  it("normalizes non-empty bodies and rejects blank bodies", () => {
    expect(normalizeTicketBody("  VPNに接続できません。  ")).toBe("VPNに接続できません。");
    expect(() => normalizeTicketBody("   ")).toThrow("body is required");
  });

  it("maps database statuses to UI labels", () => {
    expect(mapStatusToUi("new")).toBe("New");
    expect(mapStatusToUi("in_progress")).toBe("In Progress");
    expect(mapStatusToUi("waiting_for_user")).toBe("Waiting for User");
    expect(mapStatusToUi("done")).toBe("Done");
  });

  it("computes unread from latest message time and read time", () => {
    const latestMessageAt = new Date("2026-06-25T10:00:00Z");

    expect(computeUnread(latestMessageAt, undefined)).toBe(true);
    expect(computeUnread(latestMessageAt, new Date("2026-06-25T09:59:00Z"))).toBe(true);
    expect(computeUnread(latestMessageAt, new Date("2026-06-25T10:01:00Z"))).toBe(false);
  });
});
