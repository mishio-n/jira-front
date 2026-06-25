import { expect, test } from "@playwright/test";

const inquiryBody = "社外からVPNに接続できず、経費精算システムに入れません。";
const generatedTitle = "社外からVPNに接続できず、経費精算システムに入れません";
const replyBody = "VPN証明書の期限を確認してください。";

test("local persistent demo supports inquiry, attachments, infra handling, and reload persistence", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "新規問い合わせ" })).toBeVisible();
  await page.getByRole("button", { name: "問い合わせを送信" }).click();
  await expect(page.getByRole("alert")).toHaveText("問い合わせ内容を入力してください。");

  await page.getByLabel("困っている内容").fill(inquiryBody);
  await page.getByLabel("添付ファイル").setInputFiles("tests/fixtures/vpn-log.txt");
  await page.getByRole("button", { name: "問い合わせを送信" }).click();

  await expect(page.getByText(/REQ-\d+ \/ 自動生成件名/u)).toBeVisible();
  await expect(page.getByRole("heading", { name: generatedTitle })).toBeVisible();
  await expect(page.getByRole("link", { name: "vpn-log.txt" })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "vpn-log.txt" }).first().click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("vpn-log.txt");

  await page.getByRole("button", { name: /インフラコンソール/ }).click();
  await expect(page.getByRole("button", { name: "インフラ", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "担当者コンソール" })).toBeVisible();

  await page.getByRole("button", { name: new RegExp(generatedTitle) }).first().click();
  await page.getByLabel("担当者", { exact: true }).selectOption({ label: "田中 一郎" });
  await page.getByLabel("ステータス", { exact: true }).selectOption("In Progress");
  await page.getByLabel("ユーザーへ返信").fill(replyBody);
  await page.getByRole("button", { name: "返信を送信" }).click();

  await page.reload();
  await page.getByRole("button", { name: /自分の問い合わせ/ }).click();
  await page.getByRole("button", { name: new RegExp(generatedTitle) }).first().click();
  await expect(page.getByText(replyBody)).toBeVisible();

  await page.getByRole("button", { name: /構成と将来拡張/ }).click();
  await expect(page.getByRole("heading", { name: "ローカル完結構成" })).toBeVisible();
});
