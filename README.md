# Task Tracker — ALAB Technology Take-Home

A full-stack task management application built with **Node.js + Express 5**, **MongoDB + Mongoose 8**, and **React 19 + TypeScript + Vite**.

**Author:** Syed Ajmal  
**Email:** syedajmal272@gmail.com

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Project Structure](#project-structure)
3. [Scripts and Tooling](#scripts-and-tooling)
4. [API Reference](#api-reference)
5. [Engineering Notes](#engineering-notes)
6. [Known Limitations / What's Left](#known-limitations--whats-left)

---

## Quick Start

### Prerequisites

- Node.js 20 or newer (developed on 22.11). `react-router-dom` 7 requires Node ≥ 20, and the ESLint 9 toolchain requires ≥ 18.18.
- MongoDB running locally (default: `mongodb://localhost:27017/tasktracker`)  
  Or provide an Atlas URI in `server/.env`

### 1 — Clone and configure

```bash
git clone <repo-url> task-tracker
cd task-tracker

# Server environment (the only template is the .env.example at the repo root)
cp .env.example server/.env
# Edit server/.env: at minimum set MONGODB_URI and a real JWT_SECRET
```

`.env.example` holds placeholders only. `server/.env` is git-ignored, so real values are never committed.

| Variable | Placeholder in `.env.example` | Notes |
|----------|-------------------------------|-------|
| `MONGODB_URI` | `mongodb://localhost:27017/tasktracker` | Required. The server exits at startup if it is missing. Use an Atlas URI if MongoDB isn't running locally. |
| `JWT_SECRET` | `change_this_to_a_long_random_string_before_deploying` | Required to sign and verify tokens. Not checked at startup, so replace the placeholder yourself, e.g. with `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`. |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime. Defaults to `7d`. |
| `PORT` | `5000` | API port. Defaults to `5000`. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The single origin CORS allows. Defaults to the Vite dev server. |
| `NODE_ENV` | `development` | Set to `production` to leave `stack` out of error responses. |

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
# Creates alice@example.com and bob@example.com (password: Password123!),
# each with 8 sample tasks.
# Idempotent: a user that already exists is skipped, so re-running adds nothing.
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

To check the API on its own (no login needed):

```bash
curl http://localhost:5000/api/health
# {"status":"ok"}
```

---

## Project Structure

```
task-tracker/
├── .env.example               # The only env template: placeholders, no real secrets
├── .gitignore
├── README.md
├── package.json               # Root scripts (install:all, dev:*, seed, lint)
│
├── server/                    # Express API
│   ├── package.json
│   ├── package-lock.json
│   ├── eslint.config.js       # ESLint 9 flat config (Node, ES modules)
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
    ├── package-lock.json
    ├── .gitignore
    ├── index.html             # Vite entry page
    ├── vite.config.ts         # Proxy /api → localhost:5000
    ├── eslint.config.js       # ESLint 9 flat config (TypeScript + React)
    ├── tsconfig.json          # Solution file: references the two configs below
    ├── tsconfig.app.json      # Strict compiler options for src/
    ├── tsconfig.node.json     # Compiler options for vite.config.ts
    ├── public/                # Static assets (favicon.svg, icons.svg)
    └── src/
        ├── main.tsx           # React entry point
        ├── App.tsx            # Router and route definitions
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

## Scripts and Tooling

Run the root scripts from the repo root. They call the `server/` and `client/` scripts through `--prefix`.

| Where | Command | What it does |
|-------|---------|--------------|
| root | `npm run install:all` | `npm ci` in `server/` and `client/` (uses the lock files) |
| root | `npm run dev:server` | Runs the server's `dev` script |
| root | `npm run dev:client` | Runs the client's `dev` script |
| root | `npm run seed` | Runs the server's `seed` script |
| root | `npm run lint` | Lints `server/`, then `client/` |
| `server/` | `npm start` | `node src/index.js` |
| `server/` | `npm run dev` | `node --watch src/index.js` (restarts on file changes) |
| `server/` | `npm run seed` | `node src/scripts/seed.js` |
| `server/` | `npm run lint` | `eslint src` |
| `client/` | `npm run dev` | Vite dev server on port 5173, proxying `/api` to port 5000 |
| `client/` | `npm run build` | `tsc -b && vite build`, output in `client/dist/` |
| `client/` | `npm run preview` | Serves the production build locally |
| `client/` | `npm run lint` | `eslint .` |

No package has a `test` script (see [Known Limitations](#known-limitations--whats-left)).

### Linting (ESLint 9, flat config)

Both packages use ESLint 9.4.0 with an `eslint.config.js` in the flat config format, which is the default in ESLint 9. Flat config has no `.eslintrc` files and no `--ext` flag, so the config decides which files are linted and the server script is simply `eslint src`.

- `server/eslint.config.js`: the `@eslint/js` recommended rules, with ES modules and Node globals for `src/**/*.js`. `no-unused-vars` is a warning that ignores arguments starting with `_`, and `no-console` is off because the server logs with `console`.
- `client/eslint.config.js`: `typescript-eslint` recommended rules plus `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` for `**/*.{ts,tsx}`, with browser globals. `dist` is ignored.

Both lints exit 0 on the current code. The client prints one advisory warning (`react-refresh/only-export-components` in `src/contexts/AuthContext.tsx`, which exports both a provider and a hook).

---

## API Reference

Default base URL: `http://localhost:5000`. In the browser, the Vite dev server proxies `/api` to it.

Every `/api/auth/*` and `/api/tasks/*` response, including errors and the 404 for unknown routes, uses the envelope `{ success: boolean, data?, message?, errors? }`. `message` is always present on errors and on register, login and delete. Other successful responses carry only `data`. The one exception is `GET /api/health`, which returns `{ "status": "ok" }`.

Protected endpoints require `Authorization: Bearer <token>`.

### Health

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/health` | — | Liveness check |

```json
{ "status": "ok" }
```

It does not query MongoDB. It only shows that the API process is up.

---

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

Results are sorted by `dueDate` only (see [Engineering Notes](#engineering-notes)). A `page` past the last one returns `200` with an empty `items` array and the real `totalPages`; the web client then falls back to the last page.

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

`errors` appears on validation failures. When `NODE_ENV` isn't `production`, errors that reach the generic handler (for example 403, 404 and 500) also include a `stack` string.

**Status codes:**

| Status | When |
|--------|------|
| 200 / 201 | Success / resource created (`POST /api/auth/register`, `POST /api/tasks`) |
| 400 | Malformed JSON body |
| 401 | Missing, invalid or expired token; wrong email or password |
| 403 | The task exists but belongs to another user |
| 404 | The task doesn't exist, or the route is unknown |
| 409 | The email is already registered |
| 422 | Validation failed (body, query string or `:id`) |
| 500 | Unexpected server error |

---

## Engineering Notes

### Key design decisions

**Express 5** — Used for native async/await error forwarding: rejected promises in route handlers automatically invoke the error handler without wrapping in try/catch (confirmed from Express 5 migration guide). Removes substantial boilerplate.

**Express 5 query handling** — In Express 5, `req.query` is a getter-only property. The usual `req.query = parsed` in a validation middleware throws a `TypeError`, so every `GET /api/tasks` would return 500. `validate()` therefore defines an own, writable property on the request (`Object.defineProperty(req, source, ...)`), which shadows the getter. It works the same way for `body` and `params`, and controllers keep reading `req.query` as before.

**Zod over express-validator** — Zod's `safeParse` returns a discriminated union rather than modifying req state, is TypeScript-native, and coerces types (e.g. string → Date for `dueDate`) without extra config. The parsed and coerced data replaces the raw `req.body`, `req.query` or `req.params`, so controllers only see validated values.

**Ownership enforcement (403 vs 404)** — `GET`, `PATCH` and `DELETE /api/tasks/:id` load the task with `findById` first (not `findOneAndUpdate`) and compare `task.userId` with the authenticated user before returning or changing anything. If no task has that id, the response is `404 Task not found`. If the task exists but belongs to another user, it is `403`, with no task data in the body and nothing modified. Because the two cases return different codes, a logged-in user who supplies a valid id can tell that the task exists. Task ids aren't secret, so this is a deliberate, minor disclosure in exchange for clear errors. Returning `404` for both cases (for example by querying `{ _id, userId }` in one step) would remove it. The list and stats endpoints always filter by the caller's `userId`, so they never include another user's tasks.

**MongoDB indexes** — Three indexes on the Task collection:
  1. `{ userId: 1, status: 1, priority: 1 }` — covers the most common dashboard filter query
  2. `{ userId: 1, dueDate: 1 }` — in-index sort on due date, no memory sort required
  3. `{ title: 'text', description: 'text' }` — defined for full-text search, but `GET /api/tasks` currently searches with an escaped, case-insensitive regex on title and description, because `$text` only matches whole words and the UI needs substring matching. The regex can't use this index.

**Aggregation scoping** — `$match: { userId }` is the first pipeline stage in `getStatsByStatus`. This is intentional: MongoDB optimises the pipeline more effectively when the most selective filter comes first, and it prevents any cross-user data leaks even if the pipeline is extended later.

**JWT as stateless auth** — No refresh token for scope simplicity. For production: short-lived access tokens (15 min) + refresh token rotation stored in HttpOnly cookies.

**Client architecture** — Auth state lives in React context backed by localStorage. An Axios request interceptor adds the token. A response interceptor clears the stored session and redirects to `/login` when a protected request returns 401 (expired or invalid token). A failed sign-in is also a 401, but it stays on the login form and shows the server's message. All API state is managed in the `useTasks` hook to keep pages thin. The hook cancels a superseded request with an `AbortController`, so a slow response can't overwrite newer results, and refetches the last page if the current page becomes empty (for example after deleting its only task).

### Trade-offs worth knowing

**Undated tasks sort first** — A task without a due date stores `dueDate: null`, and MongoDB sorts `null` before any date. With `sortOrder=asc` (the default) undated tasks therefore come before the earliest dated task, and with `desc` they come last. Putting them last in both directions would need an extra sort key, so this was left as is.

**No `_id` tiebreaker** — Lists sort on `dueDate` only. Tasks that share a due date, or have none, have no guaranteed relative order, so in theory paging could repeat or skip a task if MongoDB returned ties in a different order between requests. In testing, 12 tasks (three on the same day, three undated) kept the same order across four repeated full passes. Adding `_id` as a second sort key would make the order deterministic.

**Due dates are stored as UTC midnight** — The date picker sends a date-only string such as `2031-05-20`, which the server stores as midnight UTC. The task card formats it with `Intl.DateTimeFormat('en-AU')` in the browser's own time zone, so viewers west of UTC (for example in the Americas) see the previous day (`19 May`), while UTC and everywhere east of it (Europe, India, Australia) see the right one. The edit form reads the stored UTC date, so it shows the date that was entered. The overdue flag compares the same stored instant with the current time, so a date-only task is flagged overdue from the start of its due day (UTC). Formatting date-only values in UTC (or storing a plain `YYYY-MM-DD` string) and comparing by date instead of by instant would fix both.

---

## Known Limitations / What's Left

| Item | Note |
|------|------|
| Refresh tokens | Only access tokens. Would add refresh + HttpOnly cookie in production. |
| Rate limiting | No `express-rate-limit`. Would add per-IP and per-user limits in production. |
| Helmet / security headers | Omitted for brevity. `helmet()` would be first middleware added for production. |
| Test suite | No automated tests written. Would use Vitest + Supertest. |
| Sort and date edge cases | Undated tasks sort first, there is no `_id` tiebreaker, and date-only due dates display a day early west of UTC. Details under Engineering Notes → Trade-offs worth knowing. |
| File uploads / attachments | Out of scope. |
| Email verification | Out of scope. |
| TypeScript on server | Server uses ESM JavaScript. Would migrate to TypeScript in a production codebase. |
