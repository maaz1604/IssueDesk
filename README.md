# IssueDesk

IssueDesk is an IT support ticket system for small teams. Employees can report a problem and follow the conversation until it’s resolved. Support agents share a queue where they can prioritize requests, assign work and see how long each fix took.

![IssueDesk agent dashboard showing open, in-progress and resolved tickets, priorities and assigned agents](docs/dashboard.png)

## Features

- **Employee requests** — Create tickets with a subject, description and priority. Employees can only view their own tickets.
- **Agent workspace** — Review all tickets or select **Assigned to me** to focus on your queue. Assign a ticket to an agent, change its priority or reopen it.
- **Search and filters** — Search by ticket number, subject, requester or assignee. Filter by status and priority.
- **Comments and attachments** — Keep the discussion and supporting files on the ticket. Each file can be up to 5 MB.
- **Resolution time** — Mark a ticket as **Resolved** to see the elapsed time since creation. Reopening it clears the resolution timestamp.

## How it works

The React frontend calls a Go REST API. Gin checks the signed-in user’s permissions before reading or updating a ticket. The backend connects to PostgreSQL on Neon and stores users, tickets, comments and attachments in four related tables.

| Layer | Technologies | Source |
| --- | --- | --- |
| Frontend | React, Vite, CSS, Lucide | [Ticket list](frontend/src/TicketList.jsx) · [Ticket details](frontend/src/TicketDetails.jsx) |
| Backend | Go, Gin, pgx | [Routes](backend/main.go) · [Ticket handlers](backend/tickets.go) |
| Authentication | bcrypt password hashes, JWT sessions in HTTP-only cookies | [Authentication handlers](backend/auth.go) |
| Database | PostgreSQL on Neon | [Schema](backend/schema.sql) · [Sample data](backend/demo.sql) |

## Getting started

You’ll need Go 1.26, Node.js 22.12 or later with npm, and an empty Neon database. The database user needs permission to create tables.

### 1. Configure the backend

Copy [`backend/.env.example`](backend/.env.example) to `backend/.env`. Enter the pooled connection details from your Neon project.

| Variable | Value |
| --- | --- |
| `PGHOST` | Pooled hostname, without the `postgresql://` prefix |
| `PGDATABASE`, `PGUSER`, `PGPASSWORD` | Database name, role and password from Neon |
| `PGSSLMODE`, `PGCHANNELBINDING` | Keep both set to `require` |
| `PGCONNECT_TIMEOUT` | Connection timeout in seconds, set to `15` by default |
| `JWT_SECRET` | A separate random secret of at least 32 characters |
| `DEMO` | Set to `true` before the first launch to try both roles with sample data. Defaults to `false`. |

Generate a value for `JWT_SECRET` with Node.js and paste the output into `backend/.env`.


### 2. Build and start the app

Run these commands from the repository root.

```sh
npm ci --prefix frontend
npm run build --prefix frontend
cd backend
go run .
```

Open [IssueDesk](http://127.0.0.1:8080). On startup, Go creates any missing tables and serves both the built frontend and the API on port 8080.

### 3. Try the ticket workflow

With `DEMO=true` and an empty users table, IssueDesk adds seven accounts and 18 tickets. Use the **Employee** and **Agent** shortcuts on the sign-in page or enter the credentials below.

| Role | Email | Password |
| --- | --- | --- |
| Employee | `employee@issuedesk.test` | `demo1234` |
| Support agent | `agent@issuedesk.test` | `demo1234` |

1. Sign in as **Employee**, create a ticket called “Can’t connect to office Wi-Fi” and note its number.
2. Sign out from the profile menu. Sign in as **Agent**, search for the number, assign the ticket to yourself and set it to **In progress**.
3. Add a comment describing the fix, mark the ticket **Resolved** and check the resolution time.

You can also [create an account](http://127.0.0.1:8080/signup) with either demo setting. Public signup always creates an employee account. Agent accounts must be provisioned separately outside demo mode.

> [!IMPORTANT]
> Use a dedicated database for the demo. Turning off `DEMO` hides the shortcuts but leaves the sample accounts and their shared password in the database.

## Frontend development

Keep the Go server running. In a second terminal, run the following from the repository root.

```sh
npm run dev --prefix frontend
```

Open the URL Vite prints. Vite reloads the page as you edit React components and forwards `/api` requests to the Go server. Rebuild the frontend to see those changes on port 8080.
