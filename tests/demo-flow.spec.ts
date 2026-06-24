import { expect, test } from "@playwright/test";

const inquiryBody = "社外からVPNに接続できず、経費精算システムに入れません。";
const generatedTitle = "社外からVPNに接続できず、経費精算システムに入れません";
const replyBody = "VPN証明書の期限を確認してください。";

test("main demo path connects user inquiry, infra handling, and Jira operation comparison", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "新規問い合わせ" })).toBeVisible();

  await page.getByRole("button", { name: "問い合わせを送信" }).click();
  await expect(page.getByRole("alert")).toHaveText("問い合わせ内容を入力してください。");

  await page.getByLabel("困っている内容").fill(inquiryBody);
  await page.getByRole("button", { name: "問い合わせを送信" }).click();

  await expect(page.getByText("INFRA-1024 / 自動生成件名")).toBeVisible();
  await expect(page.getByRole("heading", { name: generatedTitle })).toBeVisible();

  await page.getByRole("button", { name: /インフラコンソール/ }).click();
  await expect(page.getByRole("button", { name: "インフラ", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "担当者コンソール" })).toBeVisible();

  const createdTicketButton = page.getByRole("button", { name: new RegExp(`INFRA-1024\\s+${generatedTitle}`) });
  await expect(createdTicketButton).toBeVisible();
  await createdTicketButton.click();

  await page.getByLabel("担当者", { exact: true }).selectOption("infra-tanaka");
  await page.getByLabel("ステータス", { exact: true }).selectOption("In Progress");
  await page.getByLabel("ユーザーへ返信").fill(replyBody);
  await page.getByRole("button", { name: "返信を送信" }).click();

  await page.getByRole("button", { name: /自分の問い合わせ/ }).click();
  await expect(page.getByRole("button", { name: "利用者", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(replyBody)).toBeVisible();

  await page.getByRole("button", { name: /Jira運用案/ }).click();
  await expect(page.getByRole("heading", { name: "担当者側の運用範囲比較" })).toBeVisible();
});
