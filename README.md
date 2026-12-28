# Task Tracker — ALAB Technology Take-Home

A full-stack task management application built with **Node.js + Express 5**, **MongoDB + Mongoose 8**, and **React 19 + TypeScript + Vite**.

**Author:** Syed Ajmal  
**Email:** syedajmal272@gmail.com

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Project Structure](#project-structure)
3. [API Reference](#api-reference)
4. [Engineering Notes](#engineering-notes)
5. [Known Limitations / What's Left](#known-limitations--whats-left)

---

## Quick Start

### Prerequisites

- Node.js ≥ 18
- MongoDB running locally (default: `mongodb://localhost:27017/tasktracker`)  
  Or provide an Atlas URI in `server/.env`

### 1 — Clone and configure

```bash
git clone <repo-url>
cd task-tracker

# Server environment
cp .env.example server/.env
# Edit server/.env — set MONGODB_URI, JWT_SECRET, etc.
```

### 2 — Install dependencies

```bash
npm run install:all
# or individually:
# npm install --prefix server
# npm install --prefix client
```

### 3 — Seed sample data

```bash
npm run seed
# Creates alice@example.com and bob@example.com (password: Password123!)
# Idempotent — safe to run multiple times
```

### 4 — Run (two terminals)

**Terminal 1 — API server (port 5000):**

```bash
npm run dev:server
```

**Terminal 2 — React dev server (port 5173):**

```bash
npm run dev:client
```

Open [http://localhost:5173](http://localhost:5173).  
Log in with `alice@example.com` / `Password123!`.

---

## Project Structure

```
task-tracker/
├── .env.example               # Shared env template (no real secrets)
├── .gitignore
├── README.md
├── package.json               # Root scripts (install:all, seed, dev:*)
│
├── server/                    # Express API
│   ├── package.json
│   └── src/
│       ├── index.js           # App bootstrap + server listen
│       ├── config/
│       │   └── db.js          # Mongoose connection
│       ├── models/
│       │   ├── User.js        # users collection schema
│       │   └── Task.js        # tasks collection schema + indexes
│       ├── middleware/
│       │   ├── auth.js        # JWT protect middleware
│       │   ├── validate.js    # Zod validation factory
│       │   └── errorHandler.js # Centralized error handler + createError()
│       ├── validators/
│       │   ├── auth.validator.js
│       │   └── task.validator.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   └── task.controller.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   └── task.routes.js
│       └── scripts/
│           └── seed.js        # Idempotent sample data
│
└── client/                    # React + TypeScript + Vite
    ├── package.json
    ├── vite.config.ts         # Proxy /api → localhost:5000
    └── src/
        ├── types/index.ts     # Shared TypeScript types
        ├── api/
        │   ├── axios.ts       # Axios instance + interceptors
        │   ├── auth.ts        # Auth API calls
        │   └── tasks.ts       # Task API calls
        ├── contexts/
        │   └── AuthContext.tsx # Auth state, token persistence
        ├── hooks/
        │   └── useTasks.ts    # Task fetch/CRUD hook
        ├── components/
        │   ├── PrivateRoute.tsx
        │   ├── TaskCard.tsx
        │   ├── TaskFormModal.tsx
        │   ├── TaskFilters.tsx
        │   ├── TaskSummary.tsx
        │   └── Pagination.tsx
        ├── pages/
        │   ├── LoginPage.tsx
        │   ├── RegisterPage.tsx
        │   └── DashboardPage.tsx
        └── index.css          # Single CSS file, responsive
```

---

## API Reference

All endpoints return `{ success: boolean, data?, message?, errors? }`.  
Protected endpoints require `Authorization: Bearer <token>`.

### Auth

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Register a new account |
| POST | `/api/auth/login` | — | Log in, receive JWT |
| GET | `/api/auth/me` | ✓ | Get current user profile |

**Register payload:**
```json
{ "name": "Alice", "email": "alice@example.com", "password": "Password123!" }
```

**Login payload:**
```json
{ "email": "alice@example.com", "password": "Password123!" }
```

**Auth response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR...",
    "user": { "id": "...", "name": "Alice", "email": "alice@example.com" }
  }
}
```

---

### Tasks

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/tasks` | ✓ | List tasks (search, filter, sort, paginate) |
| POST | `/api/tasks` | ✓ | Create a task |
| GET | `/api/tasks/stats/by-status` | ✓ | Count tasks per status (aggregation) |
| GET | `/api/tasks/:id` | ✓ | Get a single task |
| PATCH | `/api/tasks/:id` | ✓ | Partial update |
| DELETE | `/api/tasks/:id` | ✓ | Delete a task |

**GET /api/tasks — query params:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `search` | string | — | Case-insensitive search on title + description |
| `status` | enum | — | `todo` / `in-progress` / `done` |
| `priority` | enum | — | `low` / `medium` / `high` |
| `sortOrder` | `asc`/`desc` | `asc` | Sort by dueDate |
| `page` | integer ≥ 1 | `1` | Page number |
| `limit` | 1–100 | `10` | Items per page |

**GET /api/tasks response:**
```json
{
  "success": true,
  "data": {
    "items": [ { "_id": "...", "title": "...", "status": "todo", ... } ],
    "total": 42,
    "page": 1,
    "totalPages": 5
  }
}
```

**POST /api/tasks payload:**
```json
{
  "title": "Set up CI pipeline",
  "description": "Configure GitHub Actions",
  "status": "todo",
  "priority": "high",
  "dueDate": "2025-07-01"
}
```

**GET /api/tasks/stats/by-status response:**
```json
{
  "success": true,
  "data": [
    { "status": "done",        "count": 3 },
    { "status": "in-progress", "count": 2 },
    { "status": "todo",        "count": 5 }
  ]
}
```

**Error response shape:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [ { "field": "email", "message": "Please provide a valid email" } ]
}
```

---

## Engineering Notes

### Key design decisions

**Express 5** — Used for native async/await error forwarding: rejected promises in route handlers automatically invoke the error handler without wrapping in try/catch (confirmed from Express 5 migration guide). Removes substantial boilerplate.

**Zod over express-validator** — Zod's `safeParse` returns a discriminated union rather than modifying req state, is TypeScript-native, and coerces types (e.g. string → Date for `dueDate`) without extra config. The parsed/coerced data replaces raw `req.body`, keeping controllers clean.

**Ownership enforcement** — Every mutating task endpoint loads the document first (not `findOneAndUpdate`), so we can return 403 vs 404 clearly without leaking cross-user record existence. The 403/404 split is explicit: 404 when the task doesn't exist, 403 when it exists but belongs to another user.

**MongoDB indexes** — Three indexes on the Task collection:
  1. `{ userId: 1, status: 1, priority: 1 }` — covers the most common dashboard filter query
  2. `{ userId: 1, dueDate: 1 }` — in-index sort on due date, no memory sort required
  3. `{ title: 'text', description: 'text' }` — full-text search capability; fall back to regex with escaped input for substring matching since `$text` requires exact word boundaries

**Aggregation scoping** — `$match: { userId }` is the first pipeline stage in `getStatsByStatus`. This is intentional: MongoDB optimises the pipeline more effectively when the most selective filter comes first, and it prevents any cross-user data leaks even if the pipeline is extended later.

**JWT as stateless auth** — No refresh token for scope simplicity. For production: short-lived access tokens (15 min) + refresh token rotation stored in HttpOnly cookies.

**Client architecture** — Auth state lives in React context backed by localStorage. Axios interceptors handle token injection and automatic redirect to `/login` on 401. All API state is managed in the `useTasks` hook to keep pages thin.

---

## Known Limitations / What's Left

| Item | Note |
|------|------|
| Refresh tokens | Only access tokens. Would add refresh + HttpOnly cookie in production. |
| Rate limiting | No `express-rate-limit`. Would add per-IP and per-user limits in production. |
| Helmet / security headers | Omitted for brevity. `helmet()` would be first middleware added for production. |
| Test suite | No automated tests written. Would use Vitest + Supertest. |
| File uploads / attachments | Out of scope. |
| Email verification | Out of scope. |
| TypeScript on server | Server uses ESM JavaScript. Would migrate to TypeScript in a production codebase. |
