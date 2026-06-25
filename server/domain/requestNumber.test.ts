import { describe, expect, it } from "vitest";
import { formatRequestNumber, nextRequestNumber } from "./requestNumber.js";

describe("request number helpers", () => {
  it("formats request numbers as REQ-0001", () => {
    expect(formatRequestNumber(1)).toBe("REQ-0001");
    expect(formatRequestNumber(42)).toBe("REQ-0042");
    expect(formatRequestNumber(12345)).toBe("REQ-12345");
  });

  it("computes the next request number from existing values", () => {
    expect(nextRequestNumber([])).toBe("REQ-0001");
    expect(nextRequestNumber(["REQ-0001", "REQ-0010", "INVALID"])).toBe("REQ-0011");
  });
});
