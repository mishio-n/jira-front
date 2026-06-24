import type { TicketStatus } from "../domain/types";

const statusLabels: Record<TicketStatus, string> = {
  New: "新規",
  "In Progress": "対応中",
  "Waiting for User": "ユーザー確認待ち",
  Done: "完了",
};

const statusClasses: Record<TicketStatus, string> = {
  New: "status-new",
  "In Progress": "status-in-progress",
  "Waiting for User": "status-waiting-for-user",
  Done: "status-done",
};

type StatusBadgeProps = {
  status: TicketStatus;
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`status ${statusClasses[status]}`}>{statusLabels[status]}</span>;
}
