import { useEffect, useMemo, useRef, useState } from "react";
import { AppShell, type View } from "./components/AppShell";
import { InfraConsole } from "./components/InfraConsole";
import { JiraAlternative } from "./components/JiraAlternative";
import { MetaRow } from "./components/MetaRow";
import { StatusBadge } from "./components/StatusBadge";
import { TicketDetail } from "./components/TicketDetail";
import { UserHome } from "./components/UserHome";
import { UserTickets } from "./components/UserTickets";
import { infraUsers, requesterUser, seedTickets } from "./domain/fixtures";
import { addMessage, assignTicket, changeStatus, createTicket, markRead } from "./domain/ticketService";
import type { Attachment, Role, Ticket, TicketStatus } from "./domain/types";

const users = [requesterUser, ...infraUsers];

const viewLabels: Record<View, string> = {
  new: "新規問い合わせ",
  "user-list": "自分の問い合わせ",
  "user-detail": "問い合わせ詳細",
  "infra-console": "インフラコンソール",
  "jira-alternative": "Jira運用案",
};

function getMaxTicketNumber(tickets: Ticket[]) {
  return tickets.reduce((maxNumber, ticket) => {
    const ticketNumber = Number(ticket.key.replace(/^INFRA-/u, ""));
    return Number.isFinite(ticketNumber) ? Math.max(maxNumber, ticketNumber) : maxNumber;
  }, 1023);
}

export default function App() {
  const [activeRole, setActiveRole] = useState<Role>("requester");
  const [activeView, setActiveView] = useState<View>("new");
  const [tickets, setTickets] = useState<Ticket[]>(seedTickets);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(seedTickets[0]?.id ?? "");
  const nextTicketNumberRef = useRef(getMaxTicketNumber(seedTickets) + 1);

  const currentUser = useMemo(
    () => (activeRole === "requester" ? requesterUser : infraUsers[0]),
    [activeRole],
  );

  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId),
    [selectedTicketId, tickets],
  );

  const userTickets = useMemo(
    () => tickets.filter((ticket) => ticket.requesterId === requesterUser.id),
    [tickets],
  );

  function markTicketRead(ticketId: string, role: Role) {
    setTickets((currentTickets) => {
      const ticketIndex = currentTickets.findIndex((ticket) => ticket.id === ticketId);
      if (ticketIndex < 0) {
        return currentTickets;
      }

      const readTicket = markRead(currentTickets[ticketIndex], role);
      if (readTicket === currentTickets[ticketIndex]) {
        return currentTickets;
      }

      return currentTickets.map((ticket, index) => (index === ticketIndex ? readTicket : ticket));
    });
  }

  useEffect(() => {
    if (!selectedTicketId) {
      return;
    }

    if (activeView === "user-detail") {
      markTicketRead(selectedTicketId, "requester");
      return;
    }

    if (activeView === "infra-console") {
      markTicketRead(selectedTicketId, "infra");
    }
  }, [activeView, selectedTicketId]);

  function handleRoleChange(role: Role) {
    setActiveRole(role);
    setActiveView(role === "requester" ? "user-list" : "infra-console");
  }

  function handleViewChange(view: View) {
    if (view === "infra-console") {
      setActiveRole("infra");
    }

    if (view === "new" || view === "user-list") {
      setActiveRole("requester");
    }

    setActiveView(view);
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

  function handleSubmitInquiry(body: string, attachments: Attachment[]) {
    const nextNumber = nextTicketNumberRef.current;
    nextTicketNumberRef.current += 1;

    const newTicket = createTicket({
      body,
      requester: requesterUser,
      nextNumber,
      attachments,
      now: new Date().toISOString(),
    });

    setTickets((currentTickets) => [newTicket, ...currentTickets]);
    setSelectedTicketId(newTicket.id);
    setActiveRole("requester");
    setActiveView("user-detail");
  }

  function updateTicket(updatedTicket: Ticket) {
    setTickets((currentTickets) =>
      currentTickets.map((ticket) => (ticket.id === updatedTicket.id ? updatedTicket : ticket)),
    );
  }

  function replyToTicket(ticketId: string, body: string) {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!ticket) {
      return;
    }

    updateTicket(
      addMessage({
        ticket,
        sender: currentUser,
        body,
        now: new Date().toISOString(),
      }),
    );
  }

  function assignSelectedTicket(ticketId: string, assigneeId: string) {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!ticket) {
      return;
    }

    updateTicket(assignTicket(ticket, assigneeId, new Date().toISOString()));
  }

  function changeSelectedStatus(ticketId: string, status: TicketStatus) {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!ticket) {
      return;
    }

    updateTicket(changeStatus(ticket, status, new Date().toISOString()));
  }

  function handleOpenTicket(ticketId: string) {
    setSelectedTicketId(ticketId);
    if (activeRole === "infra") {
      markTicketRead(ticketId, "infra");
      setActiveView("infra-console");
      return;
    }

    markTicketRead(ticketId, "requester");
    setActiveView("user-detail");
  }

  function handleSelectInfraTicket(ticketId: string) {
    setSelectedTicketId(ticketId);
    markTicketRead(ticketId, "infra");
  }

  function renderPlaceholder() {
    return (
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
    );
  }

  function renderActiveView() {
    if (activeView === "new") {
      return (
        <UserHome
          currentUser={requesterUser}
          recentTickets={userTickets.slice(0, 5)}
          onSubmit={handleSubmitInquiry}
          onOpenTicket={handleOpenTicket}
        />
      );
    }

    if (activeView === "user-list") {
      return <UserTickets tickets={userTickets} onOpenTicket={handleOpenTicket} />;
    }

    if (activeView === "user-detail") {
      if (selectedTicket) {
        return <TicketDetail ticket={selectedTicket} currentUser={currentUser} onReply={replyToTicket} />;
      }

      return <UserTickets tickets={userTickets} onOpenTicket={handleOpenTicket} />;
    }

    if (activeView === "infra-console") {
      return (
        <InfraConsole
          tickets={tickets}
          selectedTicket={selectedTicket}
          operators={infraUsers}
          users={users}
          currentUser={currentUser}
          onSelectTicket={handleSelectInfraTicket}
          onAssign={assignSelectedTicket}
          onStatusChange={changeSelectedStatus}
          onReply={replyToTicket}
        />
      );
    }

    if (activeView === "jira-alternative") {
      return <JiraAlternative />;
    }

    return renderPlaceholder();
  }

  return (
    <AppShell
      activeRole={activeRole}
      activeView={activeView}
      currentUser={currentUser}
      onRoleChange={handleRoleChange}
      onViewChange={handleViewChange}
    >
      {renderActiveView()}
    </AppShell>
  );
}
