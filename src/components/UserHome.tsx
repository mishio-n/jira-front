import { useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { Attachment, Ticket, User } from "../domain/types";

type UserHomeProps = {
  currentUser: User;
  recentTickets: Ticket[];
  onSubmit: (body: string, attachments: Attachment[]) => void;
  onOpenTicket: (ticketId: string) => void;
};

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatKilobytes(size: number) {
  return `${Math.max(1, Math.round(size / 1024)).toLocaleString("ja-JP")} KB`;
}

function formatUpdatedAt(value: string) {
  return dateFormatter.format(new Date(value));
}

export function UserHome({ currentUser, recentTickets, onSubmit, onOpenTicket }: UserHomeProps) {
  const bodyId = useId();
  const hintId = useId();
  const errorId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState("");

  function handleBodyChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setBody(event.target.value);

    if (error && event.target.value.trim()) {
      setError("");
    }
  }

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    setAttachments(
      selectedFiles.map((file, index) => ({
        id: `selected-${file.name}-${file.lastModified}-${index}`,
        name: file.name,
        size: file.size,
        type: file.type,
      })),
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedBody = body.trim();
    if (!trimmedBody) {
      setError("問い合わせ内容を入力してください。");
      return;
    }

    onSubmit(body, attachments);
    setBody("");
    setAttachments([]);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  const describedBy = error ? `${hintId} ${errorId}` : hintId;

  return (
    <div className="view-grid">
      <section className="panel inquiry-panel" aria-labelledby="new-inquiry-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">New inquiry</p>
            <h2 id="new-inquiry-title">新規問い合わせ</h2>
          </div>
          <div className="user-context" aria-label="送信者">
            <span>{currentUser.department}</span>
            <strong>{currentUser.name}</strong>
          </div>
        </div>

        <form className="inquiry-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor={bodyId}>困っている内容</label>
            <p id={hintId} className="hint">
              カテゴリや件名は不要です。起きていること、影響、試したことをそのまま書いてください。
            </p>
            <textarea
              id={bodyId}
              name="body"
              value={body}
              required
              rows={9}
              aria-invalid={error ? "true" : "false"}
              aria-describedby={describedBy}
              onChange={handleBodyChange}
            />
            {error ? (
              <p id={errorId} className="error-message" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="inquiry-files">添付ファイル</label>
            <p className="hint">ファイル本体は送信せず、名前・サイズ・種類だけをデモ用に保持します。</p>
            <input
              ref={fileInputRef}
              id="inquiry-files"
              className="file-input"
              name="attachments"
              type="file"
              multiple
              onChange={handleFilesChange}
            />
            {attachments.length > 0 ? (
              <ul className="attachment-list" aria-label="選択した添付ファイル">
                {attachments.map((attachment) => (
                  <li key={attachment.id}>
                    <span>{attachment.name}</span>
                    <small>{formatKilobytes(attachment.size)}</small>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <button type="submit" className="primary-button">
            問い合わせを送信
          </button>
        </form>
      </section>

      <aside className="panel recent-panel" aria-labelledby="recent-ticket-title">
        <div className="panel-heading compact-heading">
          <div>
            <p className="eyebrow">Recent</p>
            <h2 id="recent-ticket-title">最近の問い合わせ</h2>
          </div>
        </div>

        {recentTickets.length > 0 ? (
          <ul className="ticket-list">
            {recentTickets.map((ticket) => (
              <li key={ticket.id}>
                <button type="button" className="ticket-card compact-ticket" onClick={() => onOpenTicket(ticket.id)}>
                  <span className="ticket-key">{ticket.key}</span>
                  <strong>{ticket.title}</strong>
                  <span className="ticket-meta">更新 {formatUpdatedAt(ticket.updatedAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <strong>問い合わせはまだありません</strong>
            <p>送信した問い合わせがここに表示されます。</p>
          </div>
        )}
      </aside>
    </div>
  );
}
