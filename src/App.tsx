import { useEffect, useMemo, useState } from "react";
import {
  addMessage,
  createTicket,
  fetchTicketDetail,
  fetchTickets,
  fetchUsers,
  updateTicket,
} from "./api/client";
import { AppShell, type View } from "./components/AppShell";
import { InfraConsole } from "./components/InfraConsole";
import { MetaRow } from "./components/MetaRow";
import { StatusBadge } from "./components/StatusBadge";
import { SystemArchitecture } from "./components/SystemArchitecture";
import { TicketDetail } from "./components/TicketDetail";
import { UserHome } from "./components/UserHome";
import { UserTickets } from "./components/UserTickets";
import type { Role, Ticket, TicketStatus, User } from "./domain/types";

const viewLabels: Record<View, string> = {
  new: "新規問い合わせ",
  "user-list": "自分の問い合わせ",
  "user-detail": "問い合わせ詳細",
  "infra-console": "インフラコンソール",
  architecture: "構成と将来拡張",
};

export default function App() {
  const [activeRole, setActiveRole] = useState<Role>("requester");
  const [activeView, setActiveView] = useState<View>("new");
  const [users, setUsers] = useState<User[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | undefined>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const requesterUser = useMemo(() => users.find((user) => user.role === "requester"), [users]);
  const infraUsers = useMemo(() => users.filter((user) => user.role === "infra"), [users]);
  const currentUser = activeRole === "requester" ? requesterUser : infraUsers[0];

  const userTickets = useMemo(
    () => tickets.filter((ticket) => ticket.requesterId === requesterUser?.id),
    [requesterUser?.id, tickets],
  );

  useEffect(() => {
    void initialize();
  }, []);

  useEffect(() => {
    if (!currentUser) {
      return;
    }
    void refreshTickets(activeRole);
  }, [activeRole, currentUser?.id]);

  async function initialize() {
    setIsLoading(true);
    try {
      const loadedUsers = await fetchUsers();
      setUsers(loadedUsers);
      setError("");
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setIsLoading(false);
    }
  }

  async function refreshTickets(role: Role) {
    const viewer = role === "requester" ? requesterUser : infraUsers[0];
    if (!viewer) {
      return;
    }

    const scope = role === "infra" ? "all" : "mine";
    const loadedTickets = await fetchTickets({ viewerId: viewer.id, scope, viewerRole: role });
    setTickets(loadedTickets);

    if (!selectedTicket && loadedTickets[0]) {
      setSelectedTicket(loadedTickets[0]);
    }
  }

  function replaceSelectedTicket(ticket: Ticket) {
    setSelectedTicket(ticket);
    setTickets((currentTickets) => {
      const exists = currentTickets.some((item) => item.id === ticket.id);
      if (!exists) {
        return [ticket, ...currentTickets];
      }
      return currentTickets.map((item) => (item.id === ticket.id ? { ...item, ...ticket } : item));
    });
  }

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

  async function handleSubmitInquiry(body: string, attachments: File[]) {
    if (!requesterUser) {
      return;
    }

    const ticket = await createTicket({ requesterId: requesterUser.id, body, attachments });
    replaceSelectedTicket(ticket);
    setActiveRole("requester");
    setActiveView("user-detail");
    await refreshTickets("requester");
  }

  async function replyToTicket(ticketId: string, body: string, attachments: File[]) {
    if (!currentUser) {
      return;
    }

    const ticket = await addMessage({
      ticketId,
      senderId: currentUser.id,
      senderRole: activeRole,
      body,
      attachments,
    });
    replaceSelectedTicket(ticket);
    await refreshTickets(activeRole);
  }

  async function assignSelectedTicket(ticketId: string, assigneeId: string) {
    if (!currentUser) {
      return;
    }
    const ticket = await updateTicket({
      ticketId,
      viewerId: currentUser.id,
      viewerRole: activeRole,
      assigneeId,
    });
    replaceSelectedTicket(ticket);
    await refreshTickets(activeRole);
  }

  async function changeSelectedStatus(ticketId: string, status: TicketStatus) {
    if (!currentUser) {
      return;
    }
    const ticket = await updateTicket({ ticketId, viewerId: currentUser.id, viewerRole: activeRole, status });
    replaceSelectedTicket(ticket);
    await refreshTickets(activeRole);
  }

  async function handleOpenTicket(ticketId: string) {
    if (!currentUser) {
      return;
    }
    const ticket = await fetchTicketDetail({ ticketId, viewerId: currentUser.id, viewerRole: activeRole });
    replaceSelectedTicket(ticket);
    setActiveView(activeRole === "infra" ? "infra-console" : "user-detail");
    await refreshTickets(activeRole);
  }

  async function handleSelectInfraTicket(ticketId: string) {
    await handleOpenTicket(ticketId);
  }

  function renderPlaceholder() {
    return (
      <section className="panel" aria-labelledby="placeholder-title">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Local persistent demo</p>
            <h2 id="placeholder-title">{viewLabels[activeView]}</h2>
          </div>
          {selectedTicket ? <StatusBadge status={selectedTicket.status} /> : null}
        </div>

        <dl className="meta-list">
          <MetaRow label="現在のビュー">{activeView}</MetaRow>
          <MetaRow label="問い合わせ件数">{tickets.length}件</MetaRow>
          <MetaRow label="選択中の番号">{selectedTicket?.key ?? "未選択"}</MetaRow>
          <MetaRow label="現在のロール">
            {activeRole === "requester" ? "利用者" : "インフラ担当者"}
          </MetaRow>
        </dl>
      </section>
    );
  }

  function renderActiveView() {
    if (isLoading || !currentUser) {
      return (
        <section className="panel">
          <div className="empty-state">
            <strong>読み込み中</strong>
            <p>ローカルDBからデモデータを取得しています。</p>
          </div>
        </section>
      );
    }

    if (error) {
      return (
        <section className="panel">
          <div className="empty-state">
            <strong>APIに接続できません</strong>
            <p>{error}</p>
          </div>
        </section>
      );
    }

    if (activeView === "new") {
      return (
        <UserHome
          currentUser={currentUser}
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

    if (activeView === "architecture") {
      return <SystemArchitecture />;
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

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Unknown error";
}

