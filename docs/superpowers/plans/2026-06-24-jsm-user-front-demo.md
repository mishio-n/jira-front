# JSM User Front Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete front-end mock demo for an internal infrastructure inquiry portal backed conceptually by Jira Service Management.

**Architecture:** Use a Vite React TypeScript single-page app with local in-memory state. Keep domain types, seed data, ticket operations, and UI components separated so the mock can later be replaced by a Jira Service Management adapter without rewriting screens.

**Tech Stack:** Vite, React, TypeScript, Vitest, Testing Library, Playwright, lucide-react, CSS modules or plain CSS imported from `src/styles.css`.

---

## Source Spec

Implement the approved design in `docs/superpowers/specs/2026-06-24-jsm-user-front-demo-design.md`.

## File Structure

- Create `package.json`: scripts and dependencies.
- Create `index.html`: Vite app host with `lang="ja"` and viewport metadata.
- Create `vite.config.ts`: Vite React and Vitest configuration.
- Create `tsconfig.json` and `tsconfig.node.json`: TypeScript configuration.
- Create `playwright.config.ts`: browser test configuration.
- Create `src/main.tsx`: React bootstrap.
- Create `src/App.tsx`: top-level app shell, role/view routing, state orchestration.
- Create `src/domain/types.ts`: `User`, `Ticket`, `Message`, `Attachment`, and status types.
- Create `src/domain/fixtures.ts`: demo users, operators, and seed tickets.
- Create `src/domain/ticketService.ts`: pure functions for title generation, ticket creation, replies, assignment, status changes, unread flags.
- Create `src/domain/ticketService.test.ts`: unit tests for domain behavior.
- Create `src/components/AppShell.tsx`: header, role switcher, navigation, page frame.
- Create `src/components/UserHome.tsx`: new inquiry form and recent inquiries.
- Create `src/components/UserTickets.tsx`: requester ticket list.
- Create `src/components/TicketDetail.tsx`: shared user/operator detail and conversation.
- Create `src/components/InfraConsole.tsx`: operator queue and selected ticket summary.
- Create `src/components/JiraAlternative.tsx`: comparison view for the Jira-operator alternative.
- Create `src/components/StatusBadge.tsx`: status labels and visual mapping.
- Create `src/components/MetaRow.tsx`: compact metadata rows.
- Create `src/styles.css`: full responsive internal-tool styling.
- Create `tests/demo-flow.spec.ts`: Playwright coverage for the demo path.

## Implementation Tasks

### Task 1: Scaffold the Vite React TypeScript Project

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/styles.css`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "jira-front",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "tsc -b && vite build",
    "preview": "vite preview --host 127.0.0.1",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test"
  },
  "dependencies": {
    "@vitejs/plugin-react": "^6.0.3",
    "vite": "^8.1.0",
    "typescript": "^6.0.3",
    "react": "^19.2.7",
    "react-dom": "^19.2.7",
    "lucide-react": "^1.21.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.61.1",
    "@testing-library/jest-dom": "^6.9.1",
    "@testing-library/react": "^16.3.2",
    "@testing-library/user-event": "^14.6.1",
    "jsdom": "^29.1.1",
    "vitest": "^4.1.9"
  }
}
```

- [ ] **Step 2: Create Vite host files**

`index.html`:

```html
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Infra Help Desk Demo</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["@testing-library/jest-dom/vitest"],
  },
});
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx"
  },
  "include": ["src", "tests"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

`tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "module": "ESNext",
    "moduleResolution": "Node",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts", "playwright.config.ts"]
}
```

- [ ] **Step 3: Create minimal React bootstrap**

`src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`src/App.tsx`:

```tsx
export default function App() {
  return (
    <main className="boot-screen">
      <h1>Infra Help Desk Demo</h1>
      <p>Jira Service Management backed user front demo.</p>
    </main>
  );
}
```

`src/styles.css`:

```css
:root {
  color: #17202a;
  background: #f5f7fa;
  font-family:
    Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
}

button,
input,
select,
textarea {
  font: inherit;
}

button {
  cursor: pointer;
}

.boot-screen {
  display: grid;
  min-height: 100vh;
  place-content: center;
  padding: 2rem;
  text-align: center;
}
```

- [ ] **Step 4: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and dependencies install successfully.

- [ ] **Step 5: Verify build**

Run: `npm run build`

Expected: TypeScript and Vite complete successfully.

- [ ] **Step 6: Commit scaffold**

```bash
git add package.json package-lock.json index.html vite.config.ts tsconfig.json tsconfig.node.json src/main.tsx src/App.tsx src/styles.css
git commit -m "chore: scaffold React demo app"
```

### Task 2: Add Domain Model, Fixtures, and Ticket Operations

**Files:**
- Create: `src/domain/types.ts`
- Create: `src/domain/fixtures.ts`
- Create: `src/domain/ticketService.ts`
- Create: `src/domain/ticketService.test.ts`

- [ ] **Step 1: Write failing domain tests**

`src/domain/ticketService.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { infraUsers, requesterUser } from "./fixtures";
import {
  addMessage,
  assignTicket,
  changeStatus,
  createTicket,
  generateTicketTitle,
} from "./ticketService";

describe("ticketService", () => {
  it("generates a concise title from inquiry body text", () => {
    expect(generateTicketTitle("VPNに接続できず、経費精算システムに入れません。")).toBe(
      "VPNに接続できず、経費精算システムに入れません",
    );
  });

  it("creates a new ticket with a Jira-like key and initial message", () => {
    const ticket = createTicket({
      body: "社外からVPNに接続できません。",
      requester: requesterUser,
      nextNumber: 1024,
      attachments: [{ id: "att-1", name: "error.png", size: 2048, type: "image/png" }],
      now: "2026-06-24T09:00:00.000Z",
    });

    expect(ticket.key).toBe("INFRA-1024");
    expect(ticket.status).toBe("New");
    expect(ticket.title).toBe("社外からVPNに接続できません");
    expect(ticket.messages).toHaveLength(1);
    expect(ticket.unreadForInfra).toBe(true);
  });

  it("assigns and changes ticket status without mutating the original ticket", () => {
    const ticket = createTicket({
      body: "PCが起動しません。",
      requester: requesterUser,
      nextNumber: 1025,
      attachments: [],
      now: "2026-06-24T09:00:00.000Z",
    });
    const assigned = assignTicket(ticket, infraUsers[0].id, "2026-06-24T09:05:00.000Z");
    const changed = changeStatus(assigned, "In Progress", "2026-06-24T09:06:00.000Z");

    expect(ticket.assigneeId).toBeUndefined();
    expect(assigned.assigneeId).toBe(infraUsers[0].id);
    expect(changed.status).toBe("In Progress");
  });

  it("adds requester and infrastructure messages with unread flags", () => {
    const ticket = createTicket({
      body: "VPNに接続できません。",
      requester: requesterUser,
      nextNumber: 1026,
      attachments: [],
      now: "2026-06-24T09:00:00.000Z",
    });

    const infraReply = addMessage({
      ticket,
      sender: infraUsers[0],
      body: "証明書の期限を確認してください。",
      now: "2026-06-24T09:10:00.000Z",
    });

    expect(infraReply.messages.at(-1)?.senderRole).toBe("infra");
    expect(infraReply.unreadForRequester).toBe(true);
    expect(infraReply.unreadForInfra).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/domain/ticketService.test.ts`

Expected: FAIL because domain modules do not exist.

- [ ] **Step 3: Implement domain types**

`src/domain/types.ts`:

```ts
export type Role = "requester" | "infra";

export type TicketStatus = "New" | "In Progress" | "Waiting for User" | "Done";

export type MessageRole = Role | "system";

export type User = {
  id: string;
  name: string;
  email: string;
  department: string;
  role: Role;
};

export type Attachment = {
  id: string;
  name: string;
  size: number;
  type: string;
};

export type Message = {
  id: string;
  ticketId: string;
  senderId: string;
  senderRole: MessageRole;
  body: string;
  createdAt: string;
};

export type Ticket = {
  id: string;
  key: string;
  title: string;
  body: string;
  status: TicketStatus;
  requesterId: string;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
  attachments: Attachment[];
  messages: Message[];
  unreadForRequester: boolean;
  unreadForInfra: boolean;
};
```

- [ ] **Step 4: Implement fixtures**

`src/domain/fixtures.ts`:

```ts
import type { Ticket, User } from "./types";

export const requesterUser: User = {
  id: "user-sato",
  name: "佐藤 花子",
  email: "hanako.sato@example.co.jp",
  department: "経理部",
  role: "requester",
};

export const infraUsers: User[] = [
  {
    id: "infra-tanaka",
    name: "田中 一郎",
    email: "ichiro.tanaka@example.co.jp",
    department: "インフラ部",
    role: "infra",
  },
  {
    id: "infra-suzuki",
    name: "鈴木 美咲",
    email: "misaki.suzuki@example.co.jp",
    department: "インフラ部",
    role: "infra",
  },
];

export const seedTickets: Ticket[] = [
  {
    id: "ticket-1022",
    key: "INFRA-1022",
    title: "社内Wi-Fiが断続的に切断されます",
    body: "会議室Aで社内Wi-Fiが断続的に切断されます。",
    status: "In Progress",
    requesterId: requesterUser.id,
    assigneeId: infraUsers[1].id,
    createdAt: "2026-06-24T08:10:00.000Z",
    updatedAt: "2026-06-24T08:45:00.000Z",
    attachments: [],
    messages: [
      {
        id: "message-1022-1",
        ticketId: "ticket-1022",
        senderId: requesterUser.id,
        senderRole: "requester",
        body: "会議室Aで社内Wi-Fiが断続的に切断されます。",
        createdAt: "2026-06-24T08:10:00.000Z",
      },
      {
        id: "message-1022-2",
        ticketId: "ticket-1022",
        senderId: infraUsers[1].id,
        senderRole: "infra",
        body: "アクセスポイントのログを確認しています。",
        createdAt: "2026-06-24T08:45:00.000Z",
      },
    ],
    unreadForRequester: true,
    unreadForInfra: false,
  },
];
```

- [ ] **Step 5: Implement ticket service**

`src/domain/ticketService.ts`:

```ts
import type { Attachment, Ticket, TicketStatus, User } from "./types";

const trimJapaneseSentence = (text: string) =>
  text.replace(/[。.!！?？\s]+$/u, "").slice(0, 32);

export function generateTicketTitle(body: string) {
  const firstLine = body.trim().split(/\r?\n/u)[0] ?? "";
  return trimJapaneseSentence(firstLine) || "新しい問い合わせ";
}

export function createTicket(input: {
  body: string;
  requester: User;
  nextNumber: number;
  attachments: Attachment[];
  now: string;
}): Ticket {
  const key = `INFRA-${input.nextNumber}`;
  const id = `ticket-${input.nextNumber}`;

  return {
    id,
    key,
    title: generateTicketTitle(input.body),
    body: input.body.trim(),
    status: "New",
    requesterId: input.requester.id,
    createdAt: input.now,
    updatedAt: input.now,
    attachments: input.attachments,
    messages: [
      {
        id: `message-${input.nextNumber}-1`,
        ticketId: id,
        senderId: input.requester.id,
        senderRole: "requester",
        body: input.body.trim(),
        createdAt: input.now,
      },
    ],
    unreadForRequester: false,
    unreadForInfra: true,
  };
}

export function assignTicket(ticket: Ticket, assigneeId: string, now: string): Ticket {
  return { ...ticket, assigneeId, updatedAt: now };
}

export function changeStatus(ticket: Ticket, status: TicketStatus, now: string): Ticket {
  return { ...ticket, status, updatedAt: now };
}

export function addMessage(input: {
  ticket: Ticket;
  sender: User;
  body: string;
  now: string;
}): Ticket {
  const messageNumber = input.ticket.messages.length + 1;
  const body = input.body.trim();

  return {
    ...input.ticket,
    updatedAt: input.now,
    messages: [
      ...input.ticket.messages,
      {
        id: `message-${input.ticket.id}-${messageNumber}`,
        ticketId: input.ticket.id,
        senderId: input.sender.id,
        senderRole: input.sender.role,
        body,
        createdAt: input.now,
      },
    ],
    unreadForRequester: input.sender.role === "infra",
    unreadForInfra: input.sender.role === "requester",
  };
}
```

- [ ] **Step 6: Run unit tests**

Run: `npm test -- src/domain/ticketService.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit domain layer**

```bash
git add src/domain
git commit -m "feat: add demo ticket domain model"
```

### Task 3: Build App Shell and Demo State Routing

**Files:**
- Modify: `src/App.tsx`
- Create: `src/components/AppShell.tsx`
- Create: `src/components/StatusBadge.tsx`
- Create: `src/components/MetaRow.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Implement shared app shell**

`src/components/AppShell.tsx`:

```tsx
import { Inbox, LayoutDashboard, PlusCircle, RefreshCw } from "lucide-react";
import type { Role, User } from "../domain/types";

export type View = "new" | "user-list" | "infra-console" | "jira-alternative";

type AppShellProps = {
  activeRole: Role;
  activeView: View;
  currentUser: User;
  onRoleChange: (role: Role) => void;
  onViewChange: (view: View) => void;
  children: React.ReactNode;
};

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
        <div>
          <p className="eyebrow">JSM backed demo</p>
          <h1>Infra Help Desk</h1>
        </div>
        <div className="identity">
          <span>{currentUser.name}</span>
          <small>{currentUser.department}</small>
          <button type="button" className="ghost-button" onClick={() => onRoleChange(activeRole === "requester" ? "infra" : "requester")}>
            <RefreshCw size={16} aria-hidden="true" />
            {activeRole === "requester" ? "担当者に切替" : "ユーザーに切替"}
          </button>
        </div>
      </header>

      <div className="workspace">
        <nav className="sidebar" aria-label="Primary">
          <button type="button" className={activeView === "new" ? "nav-item active" : "nav-item"} onClick={() => onViewChange("new")}>
            <PlusCircle size={18} aria-hidden="true" />
            新規問い合わせ
          </button>
          <button type="button" className={activeView === "user-list" ? "nav-item active" : "nav-item"} onClick={() => onViewChange("user-list")}>
            <Inbox size={18} aria-hidden="true" />
            自分の問い合わせ
          </button>
          <button type="button" className={activeView === "infra-console" ? "nav-item active" : "nav-item"} onClick={() => onViewChange("infra-console")}>
            <LayoutDashboard size={18} aria-hidden="true" />
            担当者コンソール
          </button>
          <button type="button" className={activeView === "jira-alternative" ? "nav-item active" : "nav-item"} onClick={() => onViewChange("jira-alternative")}>
            Jira運用案
          </button>
        </nav>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
```

`src/components/StatusBadge.tsx`:

```tsx
import type { TicketStatus } from "../domain/types";

const labels: Record<TicketStatus, string> = {
  New: "新規",
  "In Progress": "対応中",
  "Waiting for User": "ユーザー確認待ち",
  Done: "完了",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`status status-${status.toLowerCase().replaceAll(" ", "-")}`}>{labels[status]}</span>;
}
```

`src/components/MetaRow.tsx`:

```tsx
export function MetaRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="meta-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
```

- [ ] **Step 2: Implement top-level state routing**

Replace `src/App.tsx`:

```tsx
import { useMemo, useState } from "react";
import { AppShell, type View } from "./components/AppShell";
import { infraUsers, requesterUser, seedTickets } from "./domain/fixtures";
import type { Role, Ticket } from "./domain/types";

export default function App() {
  const [activeRole, setActiveRole] = useState<Role>("requester");
  const [activeView, setActiveView] = useState<View>("new");
  const [tickets, setTickets] = useState<Ticket[]>(seedTickets);
  const [selectedTicketId, setSelectedTicketId] = useState(seedTickets[0]?.id);

  const currentUser = activeRole === "requester" ? requesterUser : infraUsers[0];
  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId) ?? tickets[0],
    [selectedTicketId, tickets],
  );

  return (
    <AppShell
      activeRole={activeRole}
      activeView={activeView}
      currentUser={currentUser}
      onRoleChange={(role) => {
        setActiveRole(role);
        setActiveView(role === "requester" ? "user-list" : "infra-console");
      }}
      onViewChange={setActiveView}
    >
      <section className="panel">
        <p className="eyebrow">Current view</p>
        <h2>{activeView}</h2>
        <p>Tickets loaded: {tickets.length}</p>
        <p>Selected: {selectedTicket?.key ?? "none"}</p>
        <button type="button" onClick={() => setTickets([...tickets])}>Refresh mock state</button>
        <button type="button" onClick={() => setSelectedTicketId(seedTickets[0]?.id)}>Select seed ticket</button>
      </section>
    </AppShell>
  );
}
```

- [ ] **Step 3: Add shell styles**

Append to `src/styles.css`:

```css
.app-shell {
  min-height: 100vh;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.5rem;
  background: #ffffff;
  border-bottom: 1px solid #d9e1ea;
}

.topbar h1,
.content h2 {
  margin: 0;
  letter-spacing: 0;
}

.eyebrow {
  margin: 0 0 0.25rem;
  color: #5e6c7b;
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
}

.identity {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.identity small {
  color: #5e6c7b;
}

.workspace {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  min-height: calc(100vh - 75px);
}

.sidebar {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 1rem;
  background: #edf2f7;
  border-right: 1px solid #d9e1ea;
}

.nav-item,
.ghost-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: #243447;
  min-height: 44px;
  padding: 0.6rem 0.75rem;
}

.nav-item {
  justify-content: flex-start;
  width: 100%;
}

.nav-item.active {
  border-color: #b8c7d8;
  background: #ffffff;
  color: #0f5f68;
}

.ghost-button {
  border-color: #c8d3df;
  background: #ffffff;
}

.content {
  padding: 1.5rem;
}

.panel {
  background: #ffffff;
  border: 1px solid #d9e1ea;
  border-radius: 8px;
  padding: 1rem;
}

@media (max-width: 760px) {
  .topbar,
  .identity {
    align-items: flex-start;
    flex-direction: column;
  }

  .workspace {
    grid-template-columns: 1fr;
  }

  .sidebar {
    border-right: 0;
    border-bottom: 1px solid #d9e1ea;
  }
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 5: Commit shell**

```bash
git add src/App.tsx src/components/AppShell.tsx src/components/StatusBadge.tsx src/components/MetaRow.tsx src/styles.css
git commit -m "feat: add demo app shell"
```

### Task 4: Implement User Inquiry Creation and User Views

**Files:**
- Create: `src/components/UserHome.tsx`
- Create: `src/components/UserTickets.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create user home form**

`src/components/UserHome.tsx`:

```tsx
import { Paperclip, Send } from "lucide-react";
import { useState } from "react";
import type { Attachment, Ticket, User } from "../domain/types";

type UserHomeProps = {
  currentUser: User;
  recentTickets: Ticket[];
  onSubmit: (body: string, attachments: Attachment[]) => void;
  onOpenTicket: (ticketId: string) => void;
};

export function UserHome({ currentUser, recentTickets, onSubmit, onOpenTicket }: UserHomeProps) {
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [submittedEmpty, setSubmittedEmpty] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const selected = Array.from(files ?? []).map((file, index) => ({
      id: `local-${Date.now()}-${index}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
    }));
    setAttachments(selected);
  };

  return (
    <section className="view-grid">
      <form
        className="panel inquiry-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!body.trim()) {
            setSubmittedEmpty(true);
            return;
          }
          onSubmit(body, attachments);
          setBody("");
          setAttachments([]);
          setSubmittedEmpty(false);
        }}
      >
        <p className="eyebrow">Signed in as {currentUser.department}</p>
        <h2>困っていることを入力してください</h2>
        <label className="field">
          <span>問い合わせ内容 <strong>必須</strong></span>
          <textarea
            name="body"
            rows={9}
            value={body}
            aria-describedby="body-help body-error"
            onChange={(event) => {
              setBody(event.target.value);
              if (submittedEmpty) setSubmittedEmpty(false);
            }}
            placeholder="例: 社外からVPNに接続できず、経費精算システムに入れません。"
          />
        </label>
        <p id="body-help" className="hint">カテゴリや件名は不要です。送信後に件名を自動生成します。</p>
        {submittedEmpty ? <p id="body-error" className="error" aria-live="polite">問い合わせ内容を入力してください。</p> : null}

        <label className="file-field">
          <Paperclip size={18} aria-hidden="true" />
          <span>添付ファイルを選択</span>
          <input name="attachments" type="file" multiple onChange={(event) => handleFiles(event.target.files)} />
        </label>

        {attachments.length > 0 ? (
          <ul className="attachment-list" aria-label="Selected attachments">
            {attachments.map((attachment) => (
              <li key={attachment.id}>{attachment.name} ({Math.ceil(attachment.size / 1024)} KB)</li>
            ))}
          </ul>
        ) : null}

        <button type="submit" className="primary-button">
          <Send size={18} aria-hidden="true" />
          問い合わせを送信
        </button>
      </form>

      <aside className="panel">
        <p className="eyebrow">Recent</p>
        <h2>最近の問い合わせ</h2>
        <div className="ticket-list compact">
          {recentTickets.length === 0 ? <p className="empty">問い合わせはまだありません。</p> : null}
          {recentTickets.map((ticket) => (
            <button key={ticket.id} type="button" className="ticket-row" onClick={() => onOpenTicket(ticket.id)}>
              <strong>{ticket.key}</strong>
              <span>{ticket.title}</span>
            </button>
          ))}
        </div>
      </aside>
    </section>
  );
}
```

- [ ] **Step 2: Create user ticket list**

`src/components/UserTickets.tsx`:

```tsx
import type { Ticket } from "../domain/types";
import { StatusBadge } from "./StatusBadge";

type UserTicketsProps = {
  tickets: Ticket[];
  onOpenTicket: (ticketId: string) => void;
};

export function UserTickets({ tickets, onOpenTicket }: UserTicketsProps) {
  return (
    <section className="panel">
      <p className="eyebrow">My inquiries</p>
      <h2>自分の問い合わせ</h2>
      {tickets.length === 0 ? <p className="empty">問い合わせはまだありません。</p> : null}
      <div className="ticket-table" role="list">
        {tickets.map((ticket) => (
          <button key={ticket.id} type="button" className="ticket-card" onClick={() => onOpenTicket(ticket.id)}>
            <span className="ticket-key">{ticket.key}</span>
            <span className="ticket-title">{ticket.title}</span>
            <StatusBadge status={ticket.status} />
            <span className="muted">{new Date(ticket.updatedAt).toLocaleString("ja-JP")}</span>
            {ticket.unreadForRequester ? <span className="notice">未読あり</span> : null}
          </button>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 3: Wire user views in `App.tsx`**

Update `src/App.tsx` to import `UserHome`, `UserTickets`, and `createTicket`; add handlers:

```tsx
import { useMemo, useState } from "react";
import { AppShell, type View } from "./components/AppShell";
import { UserHome } from "./components/UserHome";
import { UserTickets } from "./components/UserTickets";
import { infraUsers, requesterUser, seedTickets } from "./domain/fixtures";
import { createTicket } from "./domain/ticketService";
import type { Attachment, Role, Ticket } from "./domain/types";

export default function App() {
  const [activeRole, setActiveRole] = useState<Role>("requester");
  const [activeView, setActiveView] = useState<View>("new");
  const [tickets, setTickets] = useState<Ticket[]>(seedTickets);
  const [selectedTicketId, setSelectedTicketId] = useState(seedTickets[0]?.id);

  const currentUser = activeRole === "requester" ? requesterUser : infraUsers[0];
  const userTickets = tickets.filter((ticket) => ticket.requesterId === requesterUser.id);
  const nextNumber = 1022 + tickets.length + 1;
  const selectedTicket = useMemo(
    () => tickets.find((ticket) => ticket.id === selectedTicketId) ?? tickets[0],
    [selectedTicketId, tickets],
  );

  const openTicket = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setActiveView(activeRole === "infra" ? "infra-console" : "user-list");
  };

  const submitInquiry = (body: string, attachments: Attachment[]) => {
    const ticket = createTicket({
      body,
      requester: requesterUser,
      nextNumber,
      attachments,
      now: new Date().toISOString(),
    });
    setTickets((current) => [ticket, ...current]);
    setSelectedTicketId(ticket.id);
    setActiveView("user-list");
  };

  return (
    <AppShell
      activeRole={activeRole}
      activeView={activeView}
      currentUser={currentUser}
      onRoleChange={(role) => {
        setActiveRole(role);
        setActiveView(role === "requester" ? "user-list" : "infra-console");
      }}
      onViewChange={setActiveView}
    >
      {activeView === "new" ? (
        <UserHome currentUser={requesterUser} recentTickets={userTickets.slice(0, 3)} onSubmit={submitInquiry} onOpenTicket={openTicket} />
      ) : null}
      {activeView === "user-list" ? <UserTickets tickets={userTickets} onOpenTicket={openTicket} /> : null}
      {activeView === "infra-console" ? (
        <section className="panel">
          <p className="eyebrow">Infra console</p>
          <h2>担当者コンソール</h2>
          <p>{selectedTicket?.key ?? "No ticket selected"}</p>
        </section>
      ) : null}
      {activeView === "jira-alternative" ? (
        <section className="panel">
          <p className="eyebrow">Alternative</p>
          <h2>Jira運用案</h2>
        </section>
      ) : null}
    </AppShell>
  );
}
```

- [ ] **Step 4: Add form and list styles**

Append to `src/styles.css`:

```css
.view-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.6fr);
  gap: 1rem;
}

.field,
.file-field {
  display: grid;
  gap: 0.45rem;
  margin-block: 1rem;
}

.field span {
  font-weight: 700;
}

.field strong {
  color: #b42318;
  font-size: 0.82rem;
}

textarea,
select {
  width: 100%;
  border: 1px solid #b8c7d8;
  border-radius: 6px;
  color: #17202a;
  background: #ffffff;
  min-height: 48px;
  padding: 0.8rem;
  resize: vertical;
}

textarea:focus-visible,
select:focus-visible,
button:focus-visible {
  outline: 3px solid #167985;
  outline-offset: 2px;
}

.hint,
.muted {
  color: #5e6c7b;
}

.error,
.notice {
  color: #b42318;
  font-weight: 700;
}

.file-field {
  align-items: center;
  border: 1px dashed #9fb0c3;
  border-radius: 6px;
  grid-template-columns: auto 1fr;
  padding: 0.8rem;
}

.file-field input {
  grid-column: 1 / -1;
}

.attachment-list {
  margin: 0 0 1rem;
  padding-inline-start: 1.25rem;
}

.primary-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: 0;
  border-radius: 6px;
  background: #0f6f7a;
  color: #ffffff;
  min-height: 48px;
  padding: 0.75rem 1rem;
  font-weight: 700;
}

.ticket-list,
.ticket-table {
  display: grid;
  gap: 0.6rem;
  margin-top: 1rem;
}

.ticket-row,
.ticket-card {
  border: 1px solid #d9e1ea;
  border-radius: 6px;
  background: #ffffff;
  color: #17202a;
  text-align: left;
}

.ticket-row {
  display: grid;
  gap: 0.2rem;
  padding: 0.75rem;
}

.ticket-card {
  display: grid;
  grid-template-columns: 110px minmax(0, 1fr) 140px 180px 90px;
  gap: 0.75rem;
  align-items: center;
  padding: 0.85rem;
}

.ticket-key {
  color: #0f5f68;
  font-weight: 800;
}

.ticket-title {
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty {
  color: #5e6c7b;
  padding: 1rem 0;
}

@media (max-width: 980px) {
  .view-grid,
  .ticket-card {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 5: Verify build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 6: Commit user intake**

```bash
git add src/App.tsx src/components/UserHome.tsx src/components/UserTickets.tsx src/styles.css
git commit -m "feat: add user inquiry intake"
```

### Task 5: Implement Shared Ticket Detail and Conversation

**Files:**
- Create: `src/components/TicketDetail.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create shared ticket detail**

`src/components/TicketDetail.tsx`:

```tsx
import { MessageSquare } from "lucide-react";
import { useState } from "react";
import { infraUsers, requesterUser } from "../domain/fixtures";
import type { Ticket, User } from "../domain/types";
import { MetaRow } from "./MetaRow";
import { StatusBadge } from "./StatusBadge";

type TicketDetailProps = {
  ticket: Ticket;
  currentUser: User;
  onReply: (ticketId: string, body: string) => void;
  tools?: React.ReactNode;
};

const allUsers = [requesterUser, ...infraUsers];

const userName = (userId: string) => allUsers.find((user) => user.id === userId)?.name ?? "System";

export function TicketDetail({ ticket, currentUser, onReply, tools }: TicketDetailProps) {
  const [reply, setReply] = useState("");
  const [triedEmpty, setTriedEmpty] = useState(false);

  return (
    <section className="ticket-detail panel">
      <div className="detail-header">
        <div>
          <p className="eyebrow">{ticket.key} · 自動生成件名</p>
          <h2>{ticket.title}</h2>
        </div>
        <StatusBadge status={ticket.status} />
      </div>

      <dl className="meta-grid">
        <MetaRow label="依頼者" value={userName(ticket.requesterId)} />
        <MetaRow label="担当者" value={ticket.assigneeId ? userName(ticket.assigneeId) : "未アサイン"} />
        <MetaRow label="作成" value={new Date(ticket.createdAt).toLocaleString("ja-JP")} />
        <MetaRow label="更新" value={new Date(ticket.updatedAt).toLocaleString("ja-JP")} />
      </dl>

      {tools ? <div className="operator-tools">{tools}</div> : null}

      <div className="description-block">
        <h3>問い合わせ内容</h3>
        <p>{ticket.body}</p>
        {ticket.attachments.length > 0 ? (
          <ul className="attachment-list">
            {ticket.attachments.map((attachment) => (
              <li key={attachment.id}>{attachment.name} ({Math.ceil(attachment.size / 1024)} KB)</li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="conversation">
        <h3><MessageSquare size={18} aria-hidden="true" /> 会話</h3>
        {ticket.messages.map((message) => (
          <article key={message.id} className={`message message-${message.senderRole}`}>
            <header>
              <strong>{userName(message.senderId)}</strong>
              <span>{new Date(message.createdAt).toLocaleString("ja-JP")}</span>
            </header>
            <p>{message.body}</p>
          </article>
        ))}
      </div>

      <form
        className="reply-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reply.trim()) {
            setTriedEmpty(true);
            return;
          }
          onReply(ticket.id, reply);
          setReply("");
          setTriedEmpty(false);
        }}
      >
        <label className="field">
          <span>{currentUser.role === "infra" ? "ユーザーへ返信" : "担当者へ返信"}</span>
          <textarea rows={4} value={reply} onChange={(event) => setReply(event.target.value)} />
        </label>
        {triedEmpty ? <p className="error" aria-live="polite">返信内容を入力してください。</p> : null}
        <button type="submit" className="primary-button">返信を送信</button>
      </form>
    </section>
  );
}
```

- [ ] **Step 2: Wire detail reply behavior in `App.tsx`**

Add import:

```tsx
import { TicketDetail } from "./components/TicketDetail";
import { addMessage } from "./domain/ticketService";
```

Add handler before `return`:

```tsx
  const updateTicket = (updatedTicket: Ticket) => {
    setTickets((current) => current.map((ticket) => (ticket.id === updatedTicket.id ? updatedTicket : ticket)));
  };

  const replyToTicket = (ticketId: string, body: string) => {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!ticket) return;
    updateTicket(addMessage({ ticket, sender: currentUser, body, now: new Date().toISOString() }));
  };
```

Replace `activeView === "user-list"` branch with:

```tsx
      {activeView === "user-list" ? (
        selectedTicket ? (
          <TicketDetail ticket={selectedTicket} currentUser={currentUser} onReply={replyToTicket} />
        ) : (
          <UserTickets tickets={userTickets} onOpenTicket={openTicket} />
        )
      ) : null}
```

- [ ] **Step 3: Add detail styles**

Append to `src/styles.css`:

```css
.detail-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  border-bottom: 1px solid #d9e1ea;
  padding-bottom: 1rem;
}

.status {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  min-height: 28px;
  padding: 0.2rem 0.65rem;
  font-size: 0.85rem;
  font-weight: 800;
}

.status-new {
  background: #e7f0ff;
  color: #1d4f91;
}

.status-in-progress {
  background: #e8f7f8;
  color: #0f5f68;
}

.status-waiting-for-user {
  background: #fff4e5;
  color: #8a4b00;
}

.status-done {
  background: #e8f5ed;
  color: #246b3f;
}

.meta-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 1rem 0;
}

.meta-row {
  display: grid;
  gap: 0.25rem;
  margin: 0;
}

.meta-row dt {
  color: #5e6c7b;
  font-size: 0.8rem;
  font-weight: 700;
}

.meta-row dd {
  margin: 0;
  font-weight: 700;
}

.description-block,
.conversation,
.reply-form,
.operator-tools {
  border-top: 1px solid #d9e1ea;
  margin-top: 1rem;
  padding-top: 1rem;
}

.conversation h3 {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.message {
  border: 1px solid #d9e1ea;
  border-radius: 8px;
  margin-block: 0.7rem;
  padding: 0.85rem;
}

.message header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  color: #5e6c7b;
  font-size: 0.88rem;
}

.message-requester {
  background: #ffffff;
}

.message-infra {
  background: #f1fbfc;
}

@media (max-width: 980px) {
  .meta-grid {
    grid-template-columns: 1fr 1fr;
  }
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 5: Commit ticket detail**

```bash
git add src/App.tsx src/components/TicketDetail.tsx src/styles.css
git commit -m "feat: add ticket conversation detail"
```

### Task 6: Implement Infrastructure Console and Operator Actions

**Files:**
- Create: `src/components/InfraConsole.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create infrastructure console**

`src/components/InfraConsole.tsx`:

```tsx
import type { Ticket, TicketStatus, User } from "../domain/types";
import { StatusBadge } from "./StatusBadge";
import { TicketDetail } from "./TicketDetail";

type InfraConsoleProps = {
  tickets: Ticket[];
  selectedTicket?: Ticket;
  operators: User[];
  currentUser: User;
  onSelectTicket: (ticketId: string) => void;
  onAssign: (ticketId: string, assigneeId: string) => void;
  onStatusChange: (ticketId: string, status: TicketStatus) => void;
  onReply: (ticketId: string, body: string) => void;
};

const statuses: TicketStatus[] = ["New", "In Progress", "Waiting for User", "Done"];

export function InfraConsole({
  tickets,
  selectedTicket,
  operators,
  currentUser,
  onSelectTicket,
  onAssign,
  onStatusChange,
  onReply,
}: InfraConsoleProps) {
  return (
    <section className="console-layout">
      <aside className="panel queue-panel">
        <p className="eyebrow">Queue</p>
        <h2>担当者コンソール</h2>
        <div className="ticket-list">
          {tickets.map((ticket) => (
            <button
              key={ticket.id}
              type="button"
              className={selectedTicket?.id === ticket.id ? "queue-item selected" : "queue-item"}
              onClick={() => onSelectTicket(ticket.id)}
            >
              <span className="ticket-key">{ticket.key}</span>
              <strong>{ticket.title}</strong>
              <StatusBadge status={ticket.status} />
              {ticket.unreadForInfra ? <span className="notice">対応待ち</span> : null}
            </button>
          ))}
        </div>
      </aside>
      {selectedTicket ? (
        <TicketDetail
          ticket={selectedTicket}
          currentUser={currentUser}
          onReply={onReply}
          tools={
            <div className="tool-grid">
              <label className="field compact-field">
                <span>担当者</span>
                <select value={selectedTicket.assigneeId ?? ""} onChange={(event) => onAssign(selectedTicket.id, event.target.value)}>
                  <option value="">未アサイン</option>
                  {operators.map((operator) => (
                    <option key={operator.id} value={operator.id}>{operator.name}</option>
                  ))}
                </select>
              </label>
              <label className="field compact-field">
                <span>ステータス</span>
                <select value={selectedTicket.status} onChange={(event) => onStatusChange(selectedTicket.id, event.target.value as TicketStatus)}>
                  {statuses.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </label>
            </div>
          }
        />
      ) : (
        <section className="panel"><p className="empty">問い合わせを選択してください。</p></section>
      )}
    </section>
  );
}
```

- [ ] **Step 2: Wire operator actions in `App.tsx`**

Add imports:

```tsx
import { InfraConsole } from "./components/InfraConsole";
import { assignTicket, changeStatus } from "./domain/ticketService";
import type { Attachment, Role, Ticket, TicketStatus } from "./domain/types";
```

Add handlers:

```tsx
  const assignSelectedTicket = (ticketId: string, assigneeId: string) => {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!ticket) return;
    updateTicket(assignTicket(ticket, assigneeId, new Date().toISOString()));
  };

  const changeSelectedStatus = (ticketId: string, status: TicketStatus) => {
    const ticket = tickets.find((item) => item.id === ticketId);
    if (!ticket) return;
    updateTicket(changeStatus(ticket, status, new Date().toISOString()));
  };
```

Replace the `infra-console` branch:

```tsx
      {activeView === "infra-console" ? (
        <InfraConsole
          tickets={tickets}
          selectedTicket={selectedTicket}
          operators={infraUsers}
          currentUser={currentUser}
          onSelectTicket={setSelectedTicketId}
          onAssign={assignSelectedTicket}
          onStatusChange={changeSelectedStatus}
          onReply={replyToTicket}
        />
      ) : null}
```

- [ ] **Step 3: Add console styles**

Append to `src/styles.css`:

```css
.console-layout {
  display: grid;
  grid-template-columns: minmax(300px, 0.8fr) minmax(0, 1.6fr);
  gap: 1rem;
}

.queue-panel {
  align-self: start;
}

.queue-item {
  display: grid;
  gap: 0.45rem;
  border: 1px solid #d9e1ea;
  border-radius: 6px;
  background: #ffffff;
  color: #17202a;
  padding: 0.85rem;
  text-align: left;
}

.queue-item.selected {
  border-color: #0f6f7a;
  box-shadow: inset 4px 0 0 #0f6f7a;
}

.tool-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.compact-field {
  margin-block: 0;
}

@media (max-width: 1080px) {
  .console-layout,
  .tool-grid {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 5: Commit infra console**

```bash
git add src/App.tsx src/components/InfraConsole.tsx src/styles.css
git commit -m "feat: add infrastructure console"
```

### Task 7: Add Jira Alternative View and Polish Navigation Semantics

**Files:**
- Create: `src/components/JiraAlternative.tsx`
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1: Create Jira alternative comparison view**

`src/components/JiraAlternative.tsx`:

```tsx
export function JiraAlternative() {
  return (
    <section className="panel">
      <p className="eyebrow">Leadership comparison</p>
      <h2>担当者側の運用範囲比較</h2>
      <div className="comparison-grid">
        <article className="comparison-card recommended">
          <p className="eyebrow">第一案</p>
          <h3>自作フロントに担当者画面も持つ</h3>
          <ul>
            <li>ユーザー入口と担当者の対応状況を同じデモ内で見せられる</li>
            <li>担当者アサイン、ステータス、返信の統一感を説明しやすい</li>
            <li>属人化解消の効果を上司に伝えやすい</li>
          </ul>
        </article>
        <article className="comparison-card">
          <p className="eyebrow">代替案</p>
          <h3>担当者はJira Service Managementを使い続ける</h3>
          <ul>
            <li>自作範囲をユーザー入口と会話体験に絞れる</li>
            <li>Jiraのキュー、ワークフロー、権限を活かせる</li>
            <li>本番ではコメント同期の設計が重要になる</li>
          </ul>
        </article>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Wire alternative view in `App.tsx`**

Add import:

```tsx
import { JiraAlternative } from "./components/JiraAlternative";
```

Replace `jira-alternative` branch:

```tsx
      {activeView === "jira-alternative" ? <JiraAlternative /> : null}
```

- [ ] **Step 3: Add comparison styles**

Append to `src/styles.css`:

```css
.comparison-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 1rem;
}

.comparison-card {
  border: 1px solid #d9e1ea;
  border-radius: 8px;
  padding: 1rem;
  background: #ffffff;
}

.comparison-card.recommended {
  border-color: #0f6f7a;
  box-shadow: inset 4px 0 0 #0f6f7a;
}

.comparison-card h3 {
  margin-top: 0;
}

.comparison-card li {
  margin-block: 0.5rem;
}

@media (max-width: 860px) {
  .comparison-grid {
    grid-template-columns: 1fr;
  }
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`

Expected: PASS.

- [ ] **Step 5: Commit alternative view**

```bash
git add src/App.tsx src/components/JiraAlternative.tsx src/styles.css
git commit -m "feat: add Jira operation alternative view"
```

### Task 8: Add Automated Demo Flow Tests

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/demo-flow.spec.ts`
- Modify: `package.json`

- [ ] **Step 1: Create Playwright config**

`playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  webServer: {
    command: "npm run dev -- --port 5173",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: "http://127.0.0.1:5173",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
```

- [ ] **Step 2: Create end-to-end demo test**

`tests/demo-flow.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("main demo path creates an inquiry and completes operator reply", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "困っていることを入力してください" })).toBeVisible();
  await page.getByRole("button", { name: "問い合わせを送信" }).click();
  await expect(page.getByText("問い合わせ内容を入力してください。")).toBeVisible();

  await page.getByLabel(/問い合わせ内容/).fill("社外からVPNに接続できず、経費精算システムに入れません。");
  await page.getByRole("button", { name: "問い合わせを送信" }).click();

  await expect(page.getByText("INFRA-1024")).toBeVisible();
  await expect(page.getByRole("heading", { name: "社外からVPNに接続できず、経費精算システムに入れません" })).toBeVisible();

  await page.getByRole("button", { name: "担当者に切替" }).click();
  await expect(page.getByRole("heading", { name: "担当者コンソール" })).toBeVisible();
  await page.getByText("INFRA-1024").click();

  await page.getByLabel("担当者").selectOption("infra-tanaka");
  await page.getByLabel("ステータス").selectOption("In Progress");
  await page.getByLabel("ユーザーへ返信").fill("VPN証明書の期限を確認してください。");
  await page.getByRole("button", { name: "返信を送信" }).click();

  await page.getByRole("button", { name: "ユーザーに切替" }).click();
  await expect(page.getByText("VPN証明書の期限を確認してください。")).toBeVisible();

  await page.getByRole("button", { name: "Jira運用案" }).click();
  await expect(page.getByRole("heading", { name: "担当者側の運用範囲比較" })).toBeVisible();
});
```

- [ ] **Step 3: Run unit and E2E tests**

Run: `npm test`

Expected: PASS.

Run: `npx playwright install chromium`

Expected: Chromium browser is installed or already present.

Run: `npm run e2e`

Expected: PASS.

- [ ] **Step 4: Commit test coverage**

```bash
git add package.json package-lock.json playwright.config.ts tests/demo-flow.spec.ts
git commit -m "test: cover support portal demo flow"
```

### Task 9: Final Visual QA and Demo Run

**Files:**
- Modify only if visual QA finds concrete issues: `src/styles.css` or affected component files.

- [ ] **Step 1: Run full verification**

Run: `npm run build`

Expected: PASS.

Run: `npm test`

Expected: PASS.

Run: `npm run e2e`

Expected: PASS.

- [ ] **Step 2: Start dev server**

Run: `npm run dev -- --port 5173`

Expected: Vite serves the app at `http://127.0.0.1:5173/`.

- [ ] **Step 3: Inspect desktop viewport**

Open `http://127.0.0.1:5173/` in the browser and verify:

- New inquiry form is visible without scrolling on a 1440px-wide viewport.
- Role switcher is visible.
- Sidebar navigation does not wrap awkwardly.
- Ticket detail metadata fits without overlap.
- Infrastructure console list/detail layout is readable.

- [ ] **Step 4: Inspect mobile viewport**

Use a mobile viewport around `390x844` and verify:

- Sidebar stacks above content.
- Form fields and buttons remain at least 48px tall.
- Ticket rows stack without text overflow.
- Conversation messages do not overlap metadata.
- Comparison view stacks to one column.

- [ ] **Step 5: Fix any visual issues with targeted CSS**

Only make scoped changes. For example, if ticket titles overflow on mobile, add:

```css
@media (max-width: 520px) {
  .ticket-title {
    white-space: normal;
  }
}
```

- [ ] **Step 6: Re-run verification after visual fixes**

Run: `npm run build && npm test && npm run e2e`

Expected: PASS.

- [ ] **Step 7: Commit visual QA fixes if any**

```bash
git add src tests package.json package-lock.json
git commit -m "fix: polish demo responsive layout"
```

Skip this commit if no files changed.

## Self-Review

- Spec coverage: The plan covers the front-end mock, SSO-mocked role state, body-only inquiry creation, optional attachment metadata, generated title, Jira-like key, user list/detail, infrastructure console/detail, assignment, status changes, replies, unread/waiting indicators, Jira alternative view, validation, and main demo verification.
- Out-of-scope protection: No task adds real Jira API integration, real LLM API integration, real upload storage, authentication, notifications, permissions, classification, priority inference, or knowledge search.
- Modern web guidance applied: Forms use semantic `<form>`, visible labels, native `<textarea>`, submit handling, accessible error text, and focus-visible styles. Layout uses semantic app regions and native buttons for actions.
- Type consistency: `TicketStatus`, `Role`, `Ticket`, `User`, `Attachment`, and service function names are defined before use and reused consistently across tasks.
