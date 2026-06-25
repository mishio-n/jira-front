# Local Persistent Inquiry System Design

Date: 2026-06-25

## Purpose

This design revises the previous Jira Service Management front-end demo into a standalone internal inquiry management system.

The system owns inquiry data, conversations, assignments, statuses, and attachments. Jira and Jira Service Management are no longer part of the backend concept. Infrastructure support members handle inquiries inside this system.

The next demo should run completely on a local machine with Docker Compose and preserve data across browser reloads and container restarts when Docker volumes are kept.

## Product Direction

The product is an internal infrastructure inquiry management system.

Primary value:

1. Non-engineer employees can submit infrastructure inquiries without navigating technical forms.
2. Inquiry users and infrastructure members can keep all follow-up communication in one place.
3. Infrastructure members can manage queue, assignee, status, messages, and attachments in the same system.
4. The demo can prove local persistence with PostgreSQL and local file storage.

## Major Changes From the Previous Demo

- Remove Jira and JSM as backend assumptions.
- Remove Jira/JSM language from the UI.
- Replace Jira-like ticket keys such as `INFRA-1024` with independent request numbers such as `REQ-0001`.
- Remove the Jira operation alternative view.
- Add a `構成と将来拡張` view explaining local architecture and future production extensions.
- Keep the user inquiry flow, user ticket list/detail, shared conversation, and infrastructure console.
- Keep demo user switching, but model authentication as corporate SSO already completed.
- Replace front-end-only state with API-backed PostgreSQL persistence.
- Add local attachment upload, storage, and download.

## Architecture

Use a single Node.js application service plus PostgreSQL.

Docker Compose services:

- `app`
  - Hono on Node.js.
  - Provides REST API routes.
  - Serves the built React/Vite front end.
  - Stores uploaded files in a mounted Docker volume.
  - Runs database migrations and idempotent seed on startup.

- `postgres`
  - PostgreSQL database.
  - Stores users, tickets, messages, attachment metadata, and read state.
  - Uses a Docker volume for persistence.

Local start command:

```bash
docker compose up --build
```

Local app URL:

```text
http://localhost:3000
```

The API and front end use the same origin.

## Technology Choices

- Front end: existing React + Vite + TypeScript.
- API: Hono on Node.js.
- Database: PostgreSQL.
- ORM: Drizzle ORM.
- Migrations: drizzle-kit.
- File storage: local Docker volume mounted into the `app` container.
- Runtime orchestration: Docker Compose.

Drizzle is selected over Prisma because the system benefits from a lightweight TypeScript ORM that keeps the schema close to SQL while still supporting typed queries and migrations. This fits a Hono API and a local Docker Compose demo well.

## Screens

### 1. New Inquiry

Allows a signed-in requester to create an inquiry.

Required:

- Body text.

Optional:

- One or more attachments.

Behavior:

- The title is generated from the inquiry body.
- A request number such as `REQ-0001` is assigned by the API.
- The initial body is saved as the first message.
- Attachments are saved against the initial message.
- The user is navigated to the created inquiry detail.

### 2. My Inquiries

Shows only the current requester's tickets.

Required fields:

- Request number.
- Generated title.
- Status.
- Last updated time.
- Unread indicator.

### 3. Inquiry Detail

Shows one inquiry and its conversation.

Required:

- Request number.
- Generated title.
- Status.
- Requester.
- Assignee when available.
- Created and updated timestamps.
- Conversation messages.
- Message attachments.
- Reply form.
- Reply attachments.
- Attachment download links.

### 4. Infrastructure Console

Shows all inquiries for infrastructure members.

Required queue fields:

- Request number.
- Generated title.
- Requester.
- Status.
- Assignee or `未アサイン`.
- Last updated time.
- Waiting/unread indicator.

Required actions:

- Select a ticket.
- Assign an infrastructure member.
- Change status.
- Reply to the requester.
- Attach files to a reply.

### 5. Architecture and Future Extensions

Replaces the Jira operation alternative view.

Required content:

- Current local architecture: React, Hono, Drizzle, PostgreSQL, local file volume.
- Local demo command: `docker compose up --build`.
- Current storage: PostgreSQL for structured data and local file volume for attachments.
- Future production extensions:
  - Corporate SSO.
  - S3 attachment storage.
  - Notifications such as email, Slack, or Teams.
  - Audit logs.
  - Search and filtering.
  - Production authorization rules.

## Authentication Model

The demo assumes corporate SSO has already completed.

Implementation for this phase:

- No real login screen.
- No password authentication.
- No session or cookie implementation required.
- The front end keeps a current demo user.
- The API receives the current user ID explicitly in requests.
- User/agent switching remains as a demo and development control.

Future production work should replace explicit demo user passing with server-side identity from SSO.

## Data Model

Use PostgreSQL tables managed by Drizzle.

### users

Stores requesters and infrastructure members.

Fields:

- `id`
- `name`
- `email`
- `department`
- `role`: `requester` or `agent`
- `created_at`
- `updated_at`

Seed:

- One requester.
- Two infrastructure members.

### tickets

Stores inquiry headers.

Fields:

- `id`
- `request_number`: `REQ-0001` style display identifier.
- `title`
- `status`: `new`, `in_progress`, `waiting_for_user`, or `done`
- `requester_id`
- `assignee_id`
- `created_at`
- `updated_at`

Notes:

- The initial inquiry body is stored in `messages`, not directly on `tickets`.
- `request_number` is generated by the API.

### messages

Stores conversation entries.

Fields:

- `id`
- `ticket_id`
- `sender_id`
- `body`
- `visibility`: `public` for this MVP
- `created_at`

Notes:

- The initial inquiry body is the first message.
- Infrastructure replies and requester replies use the same table.

### attachments

Stores metadata for uploaded files.

Fields:

- `id`
- `message_id`
- `original_name`
- `stored_name`
- `mime_type`
- `size_bytes`
- `created_at`

Notes:

- File bytes are stored on disk, not in PostgreSQL.
- Each attachment belongs to a message.
- The initial inquiry and replies can both have attachments.

### ticket_reads

Stores per-user read state.

Fields:

- `ticket_id`
- `user_id`
- `last_read_at`

Behavior:

- Opening a ticket detail updates read state for the viewer.
- Lists compute unread state from latest message time compared with `last_read_at`.

## Attachment Storage

Uploaded files are saved to a Docker volume mounted into the app container.

Recommended app path:

```text
/app/uploads/<stored_name>
```

Upload behavior:

- API accepts `multipart/form-data`.
- API saves file bytes to the local upload volume.
- API saves metadata in the `attachments` table.
- If file storage fails, the related DB insert should roll back or the API should clean up partial writes.

Download behavior:

- `GET /api/attachments/:id/download`
- Looks up attachment metadata by ID.
- Reads the stored file from disk.
- Returns the original filename and MIME type.
- Returns 404 when metadata or file bytes do not exist.

Future S3 migration:

- Keep file access behind a storage helper module.
- Local storage is the only implementation in this phase.
- Do not add S3, MinIO, or S3-compatible APIs in this phase.

## API

All routes are served by the Hono app under the same origin as the front end.

### GET /api/users

Returns demo users.

Use:

- Populate requester and infrastructure user options.
- Support demo role switching.

### GET /api/tickets

Query parameters:

- `viewerId`
- Optional `scope`: `mine` or `all`

Behavior:

- `mine` returns tickets requested by the viewer.
- `all` returns all tickets for infrastructure members.
- Includes request number, title, requester, assignee, status, updated time, and unread state.

### POST /api/tickets

Content type:

- `multipart/form-data`

Fields:

- `requesterId`
- `body`
- `attachments[]`

Behavior:

- Validates body is not empty.
- Generates `REQ-0001` style request number.
- Generates title from body.
- Creates ticket.
- Creates initial message.
- Saves message attachments.
- Returns created ticket detail.

### GET /api/tickets/:id

Query parameters:

- `viewerId`

Behavior:

- Returns ticket detail with requester, assignee, messages, and attachments.
- Updates `ticket_reads` for the viewer.
- Returns 404 if the ticket does not exist.

### PATCH /api/tickets/:id

JSON body:

- Optional `assigneeId`
- Optional `status`

Behavior:

- Updates assignee and/or status.
- Updates `updated_at`.
- Returns updated ticket detail or summary.
- Returns 404 if the ticket does not exist.

### POST /api/tickets/:id/messages

Content type:

- `multipart/form-data`

Fields:

- `senderId`
- `body`
- `attachments[]`

Behavior:

- Validates body is not empty.
- Creates message.
- Saves message attachments.
- Updates ticket `updated_at`.
- Returns updated ticket detail.

### GET /api/attachments/:id/download

Behavior:

- Downloads an attachment file.
- Returns 404 for missing metadata or missing file bytes.

## Front-End Data Flow

### Initial Load

1. Fetch `GET /api/users`.
2. Set current demo user.
3. Fetch requester tickets or infrastructure queue depending on active view.

### New Inquiry

1. User enters body and selects optional files.
2. Front end posts multipart form data to `POST /api/tickets`.
3. API persists ticket, message, and attachments.
4. Front end navigates to returned detail.

### Ticket Detail

1. Front end calls `GET /api/tickets/:id?viewerId=<currentUserId>`.
2. API returns full detail and marks ticket read for viewer.
3. Front end renders conversation and attachment download links.

### Reply

1. User enters body and selects optional files.
2. Front end posts multipart form data to `POST /api/tickets/:id/messages`.
3. API persists message and attachments.
4. Front end refetches detail and relevant list.

### Assignment and Status

1. Infrastructure member updates assignee or status.
2. Front end calls `PATCH /api/tickets/:id`.
3. Front end refetches detail and queue.

## Seeding

The app should seed data automatically on startup.

Seed should be idempotent:

- Do not duplicate users on every restart.
- Do not duplicate sample tickets when data already exists.
- Use stable IDs or unique emails/request numbers to upsert seed records.

Initial seed:

- One requester.
- Two infrastructure members.
- At least one sample inquiry with conversation and no required file attachment.

## Error Handling

API errors:

- Empty body returns 400.
- Missing ticket returns 404.
- Missing attachment metadata returns 404.
- Missing file bytes returns 404.
- Database failures return 500.
- Attachment storage failure returns 500 and avoids partial persistent state where practical.

Front-end errors:

- Show a visible page-level error message when API calls fail.
- Keep validation for empty body before submit.
- Show upload/download failure without breaking the rest of the page.

## In Scope

- Docker Compose local runtime.
- Hono API.
- PostgreSQL persistence.
- Drizzle schema, migration, and query layer.
- Startup migration and idempotent seed.
- Local file upload and download.
- Request number generation with `REQ-0001` style identifiers.
- User inquiry creation, list, detail, reply.
- Infrastructure queue, detail, assignment, status change, reply.
- Attachments on initial inquiry and replies.
- Read/unread state.
- Architecture and future extension view.
- Existing React UI adapted to API-backed data.

## Out of Scope

- Jira or Jira Service Management integration.
- Real SSO implementation.
- Password login.
- Production authorization rules.
- S3 or MinIO integration.
- Notifications.
- Search and filtering.
- Audit logs.
- Admin settings screen.
- Production deployment configuration.

## Testing

### Unit and API Tests

Cover:

- Title generation.
- `REQ-0001` request number generation.
- Ticket creation.
- Message creation.
- Attachment metadata persistence.
- Read state updates.
- Status and assignee updates.
- 400/404 API error paths.

### End-to-End Tests

Cover:

- App starts through the local server.
- User creates inquiry with attachment.
- Inquiry persists after page reload.
- Infrastructure member sees the inquiry in the queue.
- Infrastructure member assigns owner and changes status.
- Infrastructure member replies with attachment.
- Requester sees reply and can download attachment.
- Architecture and future extension view renders.

### Manual / Visual QA

Verify:

- `docker compose up --build` starts the full app.
- `http://localhost:3000` opens the app.
- Data remains after browser reload.
- Data remains after container restart when volumes are preserved.
- Desktop and mobile layouts have no horizontal overflow or major overlap.
- Attachment upload and download work locally.

