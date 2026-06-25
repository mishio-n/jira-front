import { ClipboardList, Inbox, Network, PenLine, ServerCog, Shield, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import type { Role, User } from "../domain/types";

export type View = "new" | "user-list" | "user-detail" | "infra-console" | "architecture";

type AppShellProps = {
  activeRole: Role;
  activeView: View;
  currentUser?: User;
  onRoleChange: (role: Role) => void;
  onViewChange: (view: View) => void;
  children: ReactNode;
};

const viewItems: Array<{
  view: View;
  label: string;
  description: string;
  icon: typeof PenLine;
}> = [
  {
    view: "new",
    label: "新規問い合わせ",
    description: "利用者向けの簡単な起票",
    icon: PenLine,
  },
  {
    view: "user-list",
    label: "自分の問い合わせ",
    description: "利用者の問い合わせ一覧",
    icon: Inbox,
  },
  {
    view: "infra-console",
    label: "インフラコンソール",
    description: "担当者向けの対応キュー",
    icon: ServerCog,
  },
  {
    view: "architecture",
    label: "構成と将来拡張",
    description: "ローカルDB構成と発展案",
    icon: Network,
  },
];

export function AppShell({
  activeRole,
  activeView,
  currentUser,
  onRoleChange,
  onViewChange,
  children,
}: AppShellProps) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <ClipboardList aria-hidden="true" size={24} />
          <div>
            <p>Infra Help Desk</p>
            <h1>Inquiry Desk Demo</h1>
          </div>
        </div>

        <div className="identity" aria-label="現在のログインユーザー">
          <UserRound aria-hidden="true" size={20} />
          <div>
            <strong>{currentUser?.name ?? "読み込み中"}</strong>
            <span>
              {currentUser ? `${currentUser.department} / ${currentUser.email}` : "ローカルDBへ接続中"}
            </span>
          </div>
        </div>

        <div className="role-switcher" aria-label="ロール切り替え">
          <button
            type="button"
            className={activeRole === "requester" ? "role-button active" : "role-button"}
            aria-pressed={activeRole === "requester"}
            onClick={() => onRoleChange("requester")}
          >
            <UserRound aria-hidden="true" size={16} />
            利用者
          </button>
          <button
            type="button"
            className={activeRole === "infra" ? "role-button active" : "role-button"}
            aria-pressed={activeRole === "infra"}
            onClick={() => onRoleChange("infra")}
          >
            <Shield aria-hidden="true" size={16} />
            インフラ
          </button>
        </div>
      </header>

      <div className="shell-body">
        <aside className="sidebar" aria-label="デモ画面">
          <nav className="nav-list">
            {viewItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.view || (activeView === "user-detail" && item.view === "user-list");

              return (
                <button
                  key={item.view}
                  type="button"
                  className={isActive ? "nav-item active" : "nav-item"}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onViewChange(item.view)}
                >
                  <Icon aria-hidden="true" size={18} />
                  <span>
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="content">{children}</main>
      </div>
    </div>
  );
}
