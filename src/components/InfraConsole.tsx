import { useId, type ChangeEvent } from "react";
import type { Ticket, TicketStatus, User } from "../domain/types";
import { StatusBadge } from "./StatusBadge";
import { TicketDetail } from "./TicketDetail";

type InfraConsoleProps = {
  tickets: Ticket[];
  selectedTicket?: Ticket;
  operators: User[];
  users: User[];
  currentUser: User;
  onSelectTicket: (ticketId: string) => void;
  onAssign: (ticketId: string, assigneeId: string) => void;
  onStatusChange: (ticketId: string, status: TicketStatus) => void;
  onReply: (ticketId: string, body: string, attachments: File[]) => void;
};

const statuses: TicketStatus[] = ["New", "In Progress", "Waiting for User", "Done"];

const statusLabels: Record<TicketStatus, string> = {
  New: "New",
  "In Progress": "In Progress",
  "Waiting for User": "Waiting for User",
  Done: "Done",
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

export function InfraConsole({
  tickets,
  selectedTicket,
  operators,
  users,
  currentUser,
  onSelectTicket,
  onAssign,
  onStatusChange,
  onReply,
}: InfraConsoleProps) {
  const assigneeId = useId();
  const statusId = useId();

  function handleAssigneeChange(event: ChangeEvent<HTMLSelectElement>) {
    if (!selectedTicket) {
      return;
    }

    onAssign(selectedTicket.id, event.target.value);
  }

  function handleStatusChange(event: ChangeEvent<HTMLSelectElement>) {
    if (!selectedTicket) {
      return;
    }

    onStatusChange(selectedTicket.id, event.target.value as TicketStatus);
  }

  const tools = selectedTicket ? (
    <div className="tool-grid" aria-label="担当者操作">
      <div className="field compact-field">
        <label htmlFor={assigneeId}>担当者</label>
        <select id={assigneeId} value={selectedTicket.assigneeId ?? ""} onChange={handleAssigneeChange}>
          <option value="">未アサイン</option>
          {operators.map((operator) => (
            <option key={operator.id} value={operator.id}>
              {operator.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field compact-field">
        <label htmlFor={statusId}>ステータス</label>
        <select id={statusId} value={selectedTicket.status} onChange={handleStatusChange}>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {statusLabels[status]}
            </option>
          ))}
        </select>
      </div>
    </div>
  ) : null;

  return (
    <section className="console-layout" aria-label="インフラ担当者コンソール">
      <aside className="panel queue-panel" aria-labelledby="queue-title">
        <div className="panel-heading compact-heading">
          <div>
            <p className="eyebrow">Queue</p>
            <h2 id="queue-title">担当者コンソール</h2>
          </div>
          <span className="notice">{tickets.length}件</span>
        </div>

        {tickets.length > 0 ? (
          <ul className="ticket-list queue-list">
            {tickets.map((ticket) => {
              const isSelected = selectedTicket?.id === ticket.id;
              const requesterName = users.find((user) => user.id === ticket.requesterId)?.name ?? "依頼者不明";
              const assigneeName = ticket.assigneeId
                ? (users.find((user) => user.id === ticket.assigneeId)?.name ?? "担当者不明")
                : "未アサイン";

              return (
                <li key={ticket.id}>
                  <button
                    type="button"
                    className={isSelected ? "queue-item selected" : "queue-item"}
                    aria-current={isSelected ? "true" : undefined}
                    onClick={() => onSelectTicket(ticket.id)}
                  >
                    <span className="ticket-key">{ticket.key}</span>
                    <strong>{ticket.title}</strong>
                    <span className="queue-item-meta">
                      <span>依頼者 {requesterName}</span>
                      <span>担当者 {assigneeName}</span>
                      <span>更新 {formatUpdatedAt(ticket.updatedAt)}</span>
                    </span>
                    <span className="queue-item-footer">
                      <StatusBadge status={ticket.status} />
                      {ticket.unreadForInfra ? <span className="unread-indicator">対応待ち</span> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty-state">
            <strong>問い合わせはありません</strong>
            <p>利用者から問い合わせが届くと、このキューに表示されます。</p>
          </div>
        )}
      </aside>

      {selectedTicket ? (
        <TicketDetail ticket={selectedTicket} currentUser={currentUser} onReply={onReply} tools={tools} />
      ) : (
        <section className="panel console-empty" aria-labelledby="console-empty-title">
          <div className="empty-state">
            <strong id="console-empty-title">問い合わせを選択してください</strong>
            <p>左のキューから問い合わせを開くと、詳細と担当者操作が表示されます。</p>
          </div>
        </section>
      )}
    </section>
  );
}
