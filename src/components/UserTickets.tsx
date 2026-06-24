import { StatusBadge } from "./StatusBadge";
import type { Ticket } from "../domain/types";

type UserTicketsProps = {
  tickets: Ticket[];
  onOpenTicket: (ticketId: string) => void;
};

const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatUpdatedAt(value: string) {
  return dateFormatter.format(new Date(value));
}

export function UserTickets({ tickets, onOpenTicket }: UserTicketsProps) {
  return (
    <section className="panel list-panel" aria-labelledby="user-tickets-title">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">My inquiries</p>
          <h2 id="user-tickets-title">自分の問い合わせ</h2>
        </div>
        <span className="notice">{tickets.length}件</span>
      </div>

      {tickets.length > 0 ? (
        <ul className="ticket-list full-ticket-list">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <button type="button" className="ticket-card ticket-row" onClick={() => onOpenTicket(ticket.id)}>
                <span className="ticket-key">{ticket.key}</span>
                <span className="ticket-title-block">
                  <strong>{ticket.title}</strong>
                  <span>更新 {formatUpdatedAt(ticket.updatedAt)}</span>
                </span>
                <StatusBadge status={ticket.status} />
                {ticket.unreadForRequester ? <span className="unread-indicator">未読</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <strong>問い合わせはまだありません</strong>
          <p>新規問い合わせを送信すると、この一覧で状況を確認できます。</p>
        </div>
      )}
    </section>
  );
}
