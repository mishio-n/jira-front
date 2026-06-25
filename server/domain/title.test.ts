import { describe, expect, it } from "vitest";
import { generateTitle } from "./title.js";

describe("generateTitle", () => {
  it("uses the first line and trims trailing punctuation", () => {
    expect(generateTitle("VPNに接続できません。\n詳細です")).toBe("VPNに接続できません");
  });

  it("falls back for blank input", () => {
    expect(generateTitle("   ")).toBe("新しい問い合わせ");
  });
});
