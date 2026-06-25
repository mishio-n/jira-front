import { MessageSquare } from "lucide-react";
import { useId, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import type { Attachment, MessageRole, Ticket, User } from "../domain/types";
import { MetaRow } from "./MetaRow";
import { StatusBadge } from "./StatusBadge";

type TicketDetailProps = {
  ticket: Ticket;
  currentUser: User;
  onReply: (ticketId: string, body: string, attachments: File[]) => void;
  tools?: ReactNode;
  users?: User[];
};

const dateTimeFormatter = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const roleLabels: Record<MessageRole, string> = {
  requester: "依頼者",
  infra: "インフラ担当",
};

function formatDateTime(value: string) {
  return dateTimeFormatter.format(new Date(value));
}

function formatAttachmentSize(size: number) {
  return `${Math.max(1, Math.ceil(size / 1024)).toLocaleString("ja-JP")} KB`;
}

function attachmentType(attachment: Attachment) {
  return attachment.type || "種類不明";
}

export function TicketDetail({ ticket, currentUser, onReply, tools }: TicketDetailProps) {
  const replyId = useId();
  const errorId = useId();
  const [reply, setReply] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [error, setError] = useState("");

  const requesterName = ticket.requesterName;
  const assigneeName = ticket.assigneeName ?? "未アサイン";
  const replyLabel = currentUser.role === "infra" ? "ユーザーへ返信" : "担当者へ返信";

  function handleReplyChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setReply(event.target.value);

    if (error && event.target.value.trim()) {
      setError("");
    }
  }

  function handleReplySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedReply = reply.trim();
    if (!trimmedReply) {
      setError("返信内容を入力してください。");
      return;
    }

    onReply(ticket.id, trimmedReply, attachments);
    setReply("");
    setAttachments([]);
    setError("");
  }

  return (
    <article className="ticket-detail panel" aria-labelledby="ticket-detail-title">
      <header className="detail-header">
        <div>
          <p className="eyebrow">
            {ticket.key} / 自動生成件名
          </p>
          <h2 id="ticket-detail-title">{ticket.title}</h2>
        </div>
        <StatusBadge status={ticket.status} />
      </header>

      <dl className="meta-grid" aria-label="問い合わせメタデータ">
        <MetaRow label="依頼者">{requesterName}</MetaRow>
        <MetaRow label="担当者">{assigneeName}</MetaRow>
        <MetaRow label="作成">{formatDateTime(ticket.createdAt)}</MetaRow>
        <MetaRow label="更新">{formatDateTime(ticket.updatedAt)}</MetaRow>
      </dl>

      {tools ? <section className="operator-tools">{tools}</section> : null}

      <section className="description-block" aria-labelledby="description-title">
        <h3 id="description-title">問い合わせ内容</h3>
        <p>{ticket.body}</p>

        {ticket.attachments.length > 0 ? (
          <div className="attachment-section">
            <h4>添付ファイル</h4>
            <ul className="attachment-list detail-attachments">
              {ticket.attachments.map((attachment) => (
                <li key={attachment.id}>
                  {attachment.downloadUrl ? <a href={attachment.downloadUrl}>{attachment.name}</a> : <span>{attachment.name}</span>}
                  <small>
                    {attachmentType(attachment)} / {formatAttachmentSize(attachment.size)}
                  </small>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section className="conversation" aria-labelledby="conversation-title">
        <h3 id="conversation-title">
          <MessageSquare aria-hidden="true" size={18} />
          会話
        </h3>

        <div className="message-list">
          {ticket.messages.map((message) => (
            <article key={message.id} className={`message message-${message.senderRole}`}>
              <header>
                <div>
                  <strong>{message.senderName}</strong>
                  <span>{roleLabels[message.senderRole]}</span>
                </div>
                <time dateTime={message.createdAt}>{formatDateTime(message.createdAt)}</time>
              </header>
              <p>{message.body}</p>
              {message.attachments.length > 0 ? (
                <ul className="attachment-list detail-attachments">
                  {message.attachments.map((attachment) => (
                    <li key={attachment.id}>
                      {attachment.downloadUrl ? (
                        <a href={attachment.downloadUrl}>{attachment.name}</a>
                      ) : (
                        <span>{attachment.name}</span>
                      )}
                      <small>
                        {attachmentType(attachment)} / {formatAttachmentSize(attachment.size)}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <form className="reply-form" onSubmit={handleReplySubmit} noValidate>
        <div className="field">
          <label htmlFor={replyId}>{replyLabel}</label>
          <textarea
            id={replyId}
            name="reply"
            rows={4}
            value={reply}
            required
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? errorId : undefined}
            onChange={handleReplyChange}
          />
          {error ? (
            <p id={errorId} className="error-message" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor={`${replyId}-files`}>添付ファイル</label>
          <input
            id={`${replyId}-files`}
            className="file-input"
            type="file"
            multiple
            onChange={(event) => setAttachments(Array.from(event.target.files ?? []))}
          />
          {attachments.length > 0 ? (
            <ul className="attachment-list" aria-label="返信に添付するファイル">
              {attachments.map((file) => (
                <li key={`${file.name}-${file.lastModified}`}>
                  <span>{file.name}</span>
                  <small>{formatAttachmentSize(file.size)}</small>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <button type="submit" className="primary-button">
          返信を送信
        </button>
      </form>
    </article>
  );
}
