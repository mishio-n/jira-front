const FALLBACK_TITLE = "新しい問い合わせ";
const TITLE_MAX_LENGTH = 48;

export function generateTitle(body: string) {
  const firstLine = body.trim().split(/\r?\n/u)[0] ?? "";
  const title = firstLine.replace(/[。.!！?？\s]+$/u, "").slice(0, TITLE_MAX_LENGTH);

  return title || FALLBACK_TITLE;
}
