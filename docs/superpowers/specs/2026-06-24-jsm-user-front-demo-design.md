# JSM User Front Demo Design

Date: 2026-06-24

## Purpose

This demo validates a custom user-facing inquiry front end for an internal infrastructure support team. The backend concept is Jira Service Management, but the demo is a complete front-end mock. The goal is to show that non-engineer users can submit infrastructure inquiries without navigating a Jira form, and that follow-up communication can be centralized in one place.

The primary demo value is:

1. Users can submit an inquiry without confusion by writing only what they are experiencing.
2. Users and infrastructure members can continue the conversation in one unified interface.
3. Infrastructure members can see enough queue, assignment, status, and reply behavior to evaluate whether an operator console should be built.

## Scope

### In Scope

- A practical internal support portal UI.
- Signed-in SSO state mocked in the UI.
- User role and infrastructure operator role switching for the demo.
- New inquiry creation with body text as the only required input.
- Optional attachment selection, shown as file metadata only.
- LLM-like ticket title generation from the inquiry body.
- Jira-like ticket keys, such as `INFRA-1024`.
- User inquiry list and inquiry detail view.
- User reply flow in the inquiry conversation.
- Infrastructure console with all inquiries.
- Infrastructure ticket detail view.
- Assignee selection from a fixed infrastructure member list.
- Status changes.
- Infrastructure reply flow.
- Unread or waiting indicators that make follow-up state visible.
- A comparison view that presents the alternative operation model where users use the custom front end and infrastructure members continue managing work in Jira Service Management.

### Out of Scope

- Real Jira Service Management API integration.
- Real LLM API integration.
- Real file upload or storage.
- Real authentication or SSO integration.
- Notifications, email, Slack, or Teams integration.
- Full permission management.
- Category classification.
- Priority inference.
- Knowledge-base search.

## Recommended Approach

Use a complete front-end mock for the first demo.

This is preferred over a pseudo-backend or Jira adapter prototype because the current decision is primarily about workflow and user experience. The demo should make the value of a custom intake and conversation interface clear before investing in integration complexity.

The UI can still use Jira-oriented language and fields where useful, especially the ticket key, status, assignee, and a comparison view for the Jira-based operator alternative.

## Users and Roles

### Inquiry User

The inquiry user is assumed to be signed in through corporate SSO. The demo shows their name, department, and email as already known. They do not configure categories or technical fields.

Primary actions:

- Submit an inquiry by entering body text.
- Attach optional files.
- View their own inquiries.
- Open an inquiry detail.
- Read infrastructure replies.
- Reply in the conversation.

### Infrastructure Member

Infrastructure members use the operator console in the primary proposal.

Primary actions:

- View all inquiries.
- Open an inquiry detail.
- Assign an owner.
- Change status.
- Reply to the user.
- Identify unread or waiting items.

## Screens

### 1. User Home and New Inquiry

The first screen emphasizes a single text input for the user's problem. It should not ask for category, priority, or title.

Elements:

- Signed-in user summary.
- Main inquiry body input.
- Optional attachment picker.
- Submit button.
- Recent or active inquiries shortcut.

Validation:

- The submit action is disabled or shows an error when body text is empty.

Submit behavior:

- Generate a Jira-like key.
- Generate a short ticket title from the body text.
- Create a ticket with status `New`.
- Add the initial body as the first conversation entry or ticket description.
- Navigate to the user ticket detail view.

### 2. User Inquiry List

Shows only the current user's inquiries.

Elements:

- Ticket key.
- Generated title.
- Status.
- Last updated time.
- Unread or action-needed indicator.

### 3. User Inquiry Detail

Shows the created inquiry and centralizes all communication.

Elements:

- Ticket key.
- Generated title.
- Status.
- Assignee when available.
- Original inquiry body.
- Attachment metadata.
- Conversation thread.
- Reply input.

### 4. Infrastructure Console

Shows all inquiries in an operationally dense view. The purpose is to communicate that the custom front can also reduce operator-side ambiguity and individual dependency.

Elements:

- Queue/list of tickets.
- Ticket key.
- Generated title.
- Requester.
- Status.
- Assignee.
- Last updated time.
- Unread or waiting indicator.
- Detail pane or navigation to detail.

### 5. Infrastructure Ticket Detail

Allows infrastructure members to perform basic ticket handling.

Elements:

- Full ticket metadata.
- Requester information.
- Original body and attachments.
- Conversation thread.
- Assignee selector.
- Status selector.
- Reply input.

### 6. Jira Operation Alternative View

This view explains the alternative proposal:

- Custom front end handles user intake and user conversation.
- Infrastructure members continue queue, assignment, and status management in Jira Service Management.

The primary proposal remains building the infrastructure console in the custom front end. The Jira operation alternative is shown as a lower-scope option for leadership comparison.

## Data Model

The demo stores data in front-end state using sample records and user interactions during the session. Names are chosen so that the same concepts can later map to Jira Service Management.

### User

Fields:

- `id`
- `name`
- `email`
- `department`
- `role`: `requester` or `infra`

### Ticket

Fields:

- `id`
- `key`
- `title`
- `body`
- `status`
- `requesterId`
- `assigneeId`
- `createdAt`
- `updatedAt`
- `attachments`
- `messages`
- `unreadForRequester`
- `unreadForInfra`

### Message

Fields:

- `id`
- `ticketId`
- `senderId`
- `senderRole`: `requester`, `infra`, or `system`
- `body`
- `createdAt`

### Attachment

Fields:

- `id`
- `name`
- `size`
- `type`

Attachment data is not uploaded. The demo only displays selected file metadata.

## Statuses

Use a deliberately small status set:

- `New`
- `In Progress`
- `Waiting for User`
- `Done`

Japanese UI labels may be used in the app:

- `新規`
- `対応中`
- `ユーザー確認待ち`
- `完了`

## Title Generation

The demo only needs LLM-like title generation. No real LLM API is used.

Behavior:

- When a user submits body text, the app creates a concise title from the beginning or meaningful keywords of the body.
- The UI should indicate that the title was auto-generated.
- Users are not asked to edit the title during submission.

## Demo Scenario

1. Explain the current issue: inquiry channels are scattered, and exposing Jira Service Management forms directly may be confusing for non-engineer users.
2. Show a signed-in user opening the portal.
3. Submit a new inquiry by entering body text and optionally selecting an attachment.
4. Show the created inquiry detail with a Jira-like key, auto-generated title, status `New`, and conversation thread.
5. Switch to the infrastructure role.
6. Show the new ticket in the infrastructure console.
7. Assign a member, change status, and reply to the user.
8. Switch back to the user role.
9. Show that the infrastructure reply appears in the same inquiry conversation.
10. Show the Jira operation alternative comparison view.

## UI Direction

The visual style should feel like a practical internal business tool.

Guidelines:

- Use a calm white and gray base.
- Use a restrained blue or blue-green accent.
- Avoid marketing-style hero sections.
- Avoid large decorative cards and ornamental visuals.
- Prefer compact tables, lists, metadata rows, and side-by-side list/detail layouts.
- Treat conversation as part of the ticket detail, not as a standalone social chat app.
- Make status, assignee, unread state, and last update easy to scan.
- Keep the first user action focused on describing the problem.

## Error and Empty States

Required states:

- Empty inquiry body prevents submission.
- Empty inquiry list has a clear empty state.
- Attachment picker shows selected file metadata.
- Reply input prevents empty replies.

Optional polish:

- Brief success state after ticket creation or reply submission.
- Simple visual feedback after assignee or status changes.

## Verification Scope

The implementation should verify the main demo path:

- Initial app screen renders.
- A user can create an inquiry from body text.
- Created inquiry has a generated title and Jira-like key.
- Created inquiry appears in the user's list.
- Created inquiry appears in the infrastructure console.
- Infrastructure member can assign an owner.
- Infrastructure member can change status.
- Infrastructure member can reply.
- User can see the infrastructure reply.
- Empty inquiry body cannot be submitted.

## Future Integration Notes

If the concept is approved, the mock model should later map to Jira Service Management concepts:

- `Ticket.key` to Jira issue key.
- `Ticket.title` to Jira summary.
- `Ticket.body` to Jira description.
- `Ticket.status` to Jira workflow status.
- `Ticket.assigneeId` to Jira assignee.
- `Message` to Jira comments or customer-visible comments, depending on JSM configuration.
- `Attachment` to Jira attachments.

The implementation plan for this demo should not build these integrations yet.
