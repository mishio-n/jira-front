import { useMemo, useState } from "react";
import { AppShell, type View } from "./components/AppShell";
import { MetaRow } from "./components/MetaRow";
import { StatusBadge } from "./components/StatusBadge";
import { infraUsers, requesterUser, seedTickets } from "./domain/fixtures";
import type { Role, Ticket } from "./domain/types";

const viewLabels: Record<View, string> = {
  new: "新規問い合わせ",
  "user-list": "自分の問い合わせ",
  "infra-console": "インフラコンソール",
  "jira-alternative": "Jira運用案",
};

export default function App() {
  const [activeRole, setActiveRole] = useState<Role>("requester");
  const [activeView, setActiveView] = useState<View>("new");
  const [tickets, setTickets] = useState<Ticket[]>(seedTickets);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(seedTickets[0]?.id ?? "");

  const currentUser = useMemo(
    () => (activeRole === "requester" ? requesterUser : infraUsers[0]),
    [activeRole],
  );

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId) ?? tickets[0],
    [selectedTicketId, tickets],
  );

  function handleRoleChange(role: Role) {
    setActiveRole(role);
    setActiveView(role === "requester" ? "user-list" : "infra-console");
  }

  function handleRefreshSeed() {
    setTickets([...seedTickets]);
    setSelectedTicketId(seedTickets[0]?.id ?? "");
  }

  function handleSelectSeed() {
    if (tickets.length === 0) {
      return;
    }

    const currentIndex = tickets.findIndex((ticket) => ticket.id === selectedTicket?.id);
    const nextTicket = tickets[(currentIndex + 1) % tickets.length];
    setSelectedTicketId(nextTicket.id);
  }

  return (
    <AppShell
      activeRole={activeRole}
      activeView={activeView}
      currentUser={currentUser}
      onRoleChange={handleRoleChange}
      onViewChange={setActiveView}
    >
      <section className="panel" aria-labelledby="placeholder-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Task 3 placeholder</p>
            <h2 id="placeholder-title">{viewLabels[activeView]}</h2>
          </div>
          {selectedTicket ? <StatusBadge status={selectedTicket.status} /> : null}
        </div>

        <dl className="meta-list">
          <MetaRow label="現在のビュー">{activeView}</MetaRow>
          <MetaRow label="問い合わせ件数">{tickets.length}件</MetaRow>
          <MetaRow label="選択中のキー">{selectedTicket?.key ?? "未選択"}</MetaRow>
          <MetaRow label="現在のロール">
            {activeRole === "requester" ? "利用者" : "インフラ担当者"}
          </MetaRow>
        </dl>

        <div className="placeholder-copy">
          <p>
            このパネルは後続タスクの画面実装までの仮表示です。ロール、ビュー、問い合わせ状態のルーティングだけをここで確認できます。
          </p>
        </div>

        <div className="button-row">
          <button type="button" className="primary-action" onClick={handleRefreshSeed}>
            シードを再読込
          </button>
          <button type="button" className="secondary-action" onClick={handleSelectSeed}>
            シードを選択
          </button>
        </div>
      </section>
    </AppShell>
  );
}
