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

- Node.js 20 or newer (developed on 22.11). The apps run on any Node 20 release. The lint tooling (ESLint 9, typescript-eslint 8.55) needs Node 20.9 or newer, which every Node 20 LTS release meets.
- MongoDB running locally (default: `mongodb://localhost:27017/tasktracker`)  
  Or provide an Atlas URI in `server/.env`

### 1 — Clone and configure

```bash
git clone <repo-url> task-tracker
cd task-tracker

# Server environment (the only template is the .env.example at the repo root)
cp .env.example server/.env          # PowerShell: Copy-Item .env.example server\.env
# Edit server/.env: at minimum set MONGODB_URI and a real JWT_SECRET
```

`.env.example` holds placeholders only. `server/.env` is git-ignored, so real values are never committed.

| Variable | Placeholder in `.env.example` | Notes |
|----------|-------------------------------|-------|
| `MONGODB_URI` | `mongodb://localhost:27017/tasktracker` | Required. The server exits at startup if it is missing. Use an Atlas URI if MongoDB isn't running locally. |
| `JWT_SECRET` | `change_this_to_a_long_random_string_before_deploying` | Required. The server exits at startup if it is missing. With `NODE_ENV=production` it also exits when the value is the placeholder or shorter than 32 characters. In development a weak value only logs a warning. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`. |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime. Defaults to `7d`. |
| `PORT` | `5000` | API port. Defaults to `5000`. Must be an integer from 1 to 65535, otherwise the server exits at startup. |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The single origin CORS allows. Defaults to the Vite dev server. |
| `NODE_ENV` | `development` | With `production`, error responses leave out `stack` and show a generic message for 5xx errors, the `JWT_SECRET` rules above are enforced, and `npm run seed` refuses to run. |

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
# Refuses to run when NODE_ENV=production, because the demo password is public.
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
├── .env.example                 # The only env template: placeholders, no real secrets
├── .gitignore
├── README.md
├── package.json                 # Root scripts (install:all, dev:*, seed, lint)
│
├── server/                      # Express API (ES modules)
│   ├── package.json
│   ├── package-lock.json
│   ├── eslint.config.js         # ESLint 9 flat config (Node, ES modules)
│   └── src/
│       ├── index.js             # Process bootstrap: check env, connect to MongoDB, listen
│       ├── app.js               # The Express app (middleware + routes); no I/O on import
│       ├── config/
│       │   ├── env.js           # The only reader of process.env; assertServerEnv() fails fast
│       │   └── db.js            # Mongoose connection
│       ├── constants/
│       │   └── task.js          # Statuses, priorities and limits shared by model, validators, seed
│       ├── models/
│       │   ├── User.js          # users collection schema
│       │   └── Task.js          # tasks collection schema + indexes
│       ├── middleware/
│       │   ├── auth.js          # JWT protect middleware
│       │   ├── validate.js      # Zod validation factory (body, query or params)
│       │   └── errorHandler.js  # Central error handler: every error becomes the JSON envelope
│       ├── utils/
│       │   └── httpError.js     # HttpError, RequestValidationError, createError()
│       ├── validators/
│       │   ├── auth.validator.js
│       │   └── task.validator.js
│       ├── services/
│       │   ├── auth.service.js  # Password hashing, HS256 tokens, register and login
│       │   └── task.service.js  # Ownership checks, list query, status aggregation
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   └── task.controller.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   └── task.routes.js
│       └── scripts/
│           └── seed.js          # Idempotent sample data (refuses NODE_ENV=production)
│
└── client/                      # React + TypeScript + Vite
    ├── package.json
    ├── package-lock.json
    ├── .gitignore
    ├── index.html               # Vite entry page
    ├── vite.config.ts           # Proxy /api → localhost:5000
    ├── eslint.config.js         # ESLint 9 flat config (TypeScript + React)
    ├── tsconfig.json            # Solution file: references the two configs below
    ├── tsconfig.app.json        # Strict compiler options for src/
    ├── tsconfig.node.json       # Compiler options for vite.config.ts
    ├── public/
    │   └── favicon.svg
    └── src/
        ├── main.tsx             # React entry point
        ├── App.tsx              # Router and route definitions
        ├── index.css            # Single CSS file, responsive
        ├── types/index.ts       # Shared TypeScript types
        ├── constants/
        │   └── task.ts          # Status and priority values, labels, type guards, field limits
        ├── api/
        │   ├── axios.ts         # Axios instance + token and 401 interceptors
        │   ├── auth.ts          # Auth API calls
        │   ├── tasks.ts         # Task API calls
        │   └── errors.ts        # getApiErrorMessage(), isRequestCanceled()
        ├── contexts/
        │   ├── AuthContext.ts   # The context object only (keeps fast refresh working)
        │   └── AuthProvider.tsx # Auth state and session persistence
        ├── hooks/
        │   ├── useAuth.ts       # Reads the auth context
        │   ├── useTasks.ts      # Task fetch/CRUD hook (cancellation, page clamp)
        │   └── useDebouncedValue.ts
        ├── utils/
        │   ├── session.ts       # localStorage session read/write with a shape check
        │   └── date.ts          # Due dates as calendar days: format, overdue, input value
        ├── components/
        │   ├── PrivateRoute.tsx
        │   ├── TaskCard.tsx
        │   ├── TaskFormModal.tsx
        │   ├── TaskFilters.tsx
        │   ├── TaskSummary.tsx
        │   └── Pagination.tsx
        └── pages/
            ├── LoginPage.tsx
            ├── RegisterPage.tsx
            └── DashboardPage.tsx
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
| `client/` | `npm run typecheck` | `tsc -b`: type-checks `src/` and `vite.config.ts`, emits nothing |
| `client/` | `npm run build` | `tsc -b && vite build`, output in `client/dist/` |
| `client/` | `npm run preview` | Serves the production build locally |
| `client/` | `npm run lint` | `eslint .` |

No package has a `test` script (see [Known Limitations](#known-limitations--whats-left)).

### Linting (ESLint 9, flat config)

Both packages use ESLint 9 (9.39.5) with an `eslint.config.js` in the flat config format, which is the default in ESLint 9. Flat config has no `.eslintrc` files and no `--ext` flag, so the config decides which files are linted and the server script is simply `eslint src`.

- `server/eslint.config.js`: the `@eslint/js` recommended rules, with ES modules and Node globals for `src/**/*.js`. `no-unused-vars` is a warning that ignores arguments starting with `_`, and `no-console` is off because the server logs with `console`.
- `client/eslint.config.js`: `typescript-eslint` recommended rules plus `eslint-plugin-react-hooks` and `eslint-plugin-react-refresh` for `**/*.{ts,tsx}`, with browser globals. `dist` is ignored.

Both lints exit 0 with no warnings, and no source file carries an `eslint-disable`, `@ts-ignore` or `@ts-expect-error` comment.

### Verifying a checkout

These commands are written for PowerShell and run from the repo root. Each one sets its own working directory, so none depends on where the shell was left.

```powershell
# Lock files agree with package.json (installs nothing)
npm --prefix .\server ci --dry-run
npm --prefix .\client ci --dry-run

# Server: syntax of every source file, then lint
Get-ChildItem .\server\src -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw "Syntax error in $($_.Name)" } }
npm --prefix .\server run lint

# Client: types, lint, production build (output in client\dist, which is git-ignored)
npm --prefix .\client run typecheck
npm --prefix .\client run lint
npm --prefix .\client run build

# Seed twice: the second run must skip both users and add nothing
npm run seed
npm run seed
```

Use the `typecheck` script rather than `npm --prefix .\client exec -- tsc -b`. `npm exec` keeps the caller's working directory, so from the repo root `tsc` looks for `tsconfig.json` there and fails with `TS5083`. `npm run` starts in the package directory.

---

## API Reference

Default base URL: `http://localhost:5000`. In the browser, the Vite dev server proxies `/api` to it.

Every `/api/auth/*` and `/api/tasks/*` response, including errors and the 404 for unknown routes, uses the envelope `{ success: boolean, data?, message?, errors? }`. `message` is always present on errors and on register, login and delete. Other successful responses carry only `data`. The one exception is `GET /api/health`, which returns `{ "status": "ok" }`.

Protected endpoints require `Authorization: Bearer <token>`. JSON request bodies are limited to 16 kb.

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

Rules: `name` 2–100 characters, a valid `email` (stored lower-case), `password` 8 to 72 bytes. Login accepts any non-empty password.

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

The token is an HS256 JWT whose `sub` is the user id. Tokens signed with any other algorithm are rejected, even with the right secret.

`GET /api/auth/me` returns `{ "success": true, "data": { "user": { "id": "...", "name": "...", "email": "..." } } }`.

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

**Task fields (POST and PATCH):**

| Field | Rule |
|-------|------|
| `title` | Required on create. 1–200 characters after trimming. |
| `description` | Optional. Up to 2000 characters after trimming. |
| `status` | `todo` (default), `in-progress` or `done`. |
| `priority` | `low`, `medium` (default) or `high`. |
| `dueDate` | Optional. A date string (`2031-05-20` or a full ISO timestamp), or `null` to clear it. Anything that is not a string, such as a number or a boolean, is rejected with 422. |

A PATCH must contain at least one field. Unknown fields, including `userId`, are ignored.

**GET /api/tasks — query params:**

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `search` | string, up to 200 characters | — | Case-insensitive substring match on title + description |
| `status` | enum | — | `todo` / `in-progress` / `done` |
| `priority` | enum | — | `low` / `medium` / `high` |
| `sortOrder` | `asc`/`desc` | `asc` | Sort by dueDate |
| `page` | integer 1–10,000 | `1` | Page number |
| `limit` | 1–100 | `10` | Items per page |

Results are sorted by `dueDate` in the requested direction, with `_id` as a tiebreaker in the same direction, so tasks that share a due date keep a fixed order from page to page (see [Engineering Notes](#engineering-notes)). A `page` past the last one returns `200` with an empty `items` array and the real `totalPages`; the web client then falls back to the last page.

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

**GET /api/tasks/stats/by-status response:** every status is present, with `0` where there are no tasks.
```json
{
  "success": true,
  "data": [
    { "status": "todo",        "count": 5 },
    { "status": "in-progress", "count": 2 },
    { "status": "done",        "count": 3 }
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

`errors` appears on validation failures. When `NODE_ENV` isn't `production`, errors that reach the generic handler (for example 403, 404 and 500) also include a `stack` string. In production there is no `stack`, and a 5xx response says only `Internal server error`; the details go to the server log.

**Status codes:**

| Status | When |
|--------|------|
| 200 / 201 | Success / resource created (`POST /api/auth/register`, `POST /api/tasks`) |
| 400 | Malformed JSON body |
| 401 | Missing, malformed, expired, not-yet-valid or wrongly signed token; a token for a deleted user; wrong email or password |
| 403 | The task exists but belongs to another user |
| 404 | The task doesn't exist, or the route is unknown |
| 409 | The email is already registered |
| 413 | The JSON body is larger than 16 kb |
| 422 | Validation failed (body, query string or `:id`), for example `page` above 10,000, a non-string `dueDate`, or a password longer than 72 bytes |
| 500 | Unexpected server error |

---

## Engineering Notes

### Server layers

```
request → route → protect (JWT) → validate (Zod) → controller → service → Mongoose model
                                                                   │
                           errorHandler (JSON envelope) ◄──────────┘  throws HttpError
```

- `routes/` connect middleware to controllers and do nothing else.
- `middleware/validate.js` parses `body`, `query` or `params` with a Zod schema and replaces the raw input with the parsed result, so everything after it sees validated, coerced values.
- `controllers/` translate HTTP to and from one service call. They hold no rules.
- `services/` hold the rules: ownership checks, the list query, the aggregation, password hashing and tokens. They throw `HttpError` (`utils/httpError.js`) and know nothing about `req` or `res`.
- `app.js` builds the Express app and has no side effects on import (no database, no port), so a test can import it and drive it over HTTP. `index.js` is only the bootstrap: check the environment, connect, listen.
- `config/env.js` is the only module that reads `process.env`. `constants/task.js` is the single source for statuses, priorities and limits, used by the model, the validators, the aggregation and the seed script.

### Key design decisions

**Express 5** — Used for native async/await error forwarding: rejected promises in route handlers and middleware (such as `protect`) automatically invoke the error handler without wrapping in try/catch (confirmed from the Express 5 migration guide). Removes substantial boilerplate.

**Express 5 query handling** — In Express 5, `req.query` is a getter-only property. The usual `req.query = parsed` in a validation middleware throws a `TypeError`, so every `GET /api/tasks` would return 500. `validate()` therefore defines an own property on the request (`Object.defineProperty(req, source, ...)`), which shadows the getter. The property stays writable because the router reassigns `req.params` for each matched layer. It works the same way for `body` and `params`, and controllers keep reading `req.query` as before.

**Zod over express-validator** — Zod's `safeParse` returns a discriminated union rather than modifying req state, is TypeScript-native, and coerces types without extra config. The parsed and coerced data replaces the raw `req.body`, `req.query` or `req.params`, so controllers only see validated values. `dueDate` is `z.string().pipe(z.coerce.date()).nullable()`: `z.coerce.date()` on its own runs `new Date(value)` on anything, so `0` or `true` would be stored as a date in 1970 without complaint. The `.pipe()` requires a string first.

**Ownership enforcement (403 vs 404)** — `GET`, `PATCH` and `DELETE /api/tasks/:id` go through `findOwnedTask` in `task.service.js`. It loads the task with `findById` first (not `findOneAndUpdate`) and compares `task.userId` with the authenticated user before returning or changing anything. If no task has that id, the response is `404 Task not found`. If the task exists but belongs to another user, it is `403`, with no task data in the body and nothing modified. Because the two cases return different codes, a logged-in user who supplies a valid id can tell that the task exists. Task ids aren't secret, so this is a deliberate, minor disclosure in exchange for clear errors. Returning `404` for both cases (for example by querying `{ _id, userId }` in one step) would remove it. The list and stats endpoints always filter by the caller's `userId`, so they never include another user's tasks. The owner of a new task comes from the token, never from the request body, and `Task.userId` is immutable in the schema, so a task cannot change hands.

**MongoDB indexes** — Every query is scoped to one user first, so each index starts with `userId`. Three indexes besides the default `_id`:
  1. `{ userId: 1, status: 1, priority: 1 }` — the dashboard filters. Because `userId` is the leading key, it also serves plain per-user lookups, which is why `userId` has no index of its own.
  2. `{ userId: 1, dueDate: 1, _id: 1 }` — the list sort. `dueDate` is not unique (many tasks share a day, and every undated task ties), and MongoDB gives no order guarantee between ties, so paging could repeat or skip a task. `_id` is unique, so `{ dueDate, _id }` is a total order. Having `_id` in the index lets MongoDB walk the index in order instead of sorting in memory, and scanning it backwards serves the descending sort as long as both keys flip together (`{ dueDate: -1, _id: -1 }`). `explain()` shows an index scan with no in-memory `SORT` stage for both directions. With the earlier `{ userId, dueDate }` index, adding `_id` to the sort forced a blocking in-memory sort.
  3. `{ title: 'text', description: 'text' }` — defined for full-text search, but `GET /api/tasks` currently searches with an escaped, case-insensitive regex on title and description, because `$text` only matches whole words and the UI needs substring matching. The regex can't use this index.

  Mongoose creates missing indexes at startup but never drops old ones. A database created by an earlier version of this project also keeps `userId_1` and `userId_1_dueDate_1`. They do no harm but cost writes. Drop them in `mongosh` with `db.tasks.dropIndex('userId_1')` and `db.tasks.dropIndex('userId_1_dueDate_1')`, or run `Task.syncIndexes()` once. On a large production collection, build indexes through a migration instead of relying on startup.

**Pagination limits and the page clamp** — `limit` is capped at 100 and `page` at 10,000. The skip is `(page - 1) * limit`, and an absurd page such as `1e308` used to turn into a meaningless skip value, so it now answers 422. A page past the last one is not an error: the API returns `200` with empty `items` and the real `totalPages`. The web client relies on that. When its page comes back empty while tasks still match (for example after deleting the only task on the last page), `useTasks` requests the new last page instead of showing an empty list.

**Aggregation scoping** — `$match: { userId }` is the first pipeline stage in `countByStatus`. This is intentional: it narrows the pipeline to the caller's documents before any grouping, and it is what keeps the counts from including another user's tasks, even if the pipeline is extended later. Aggregation stages skip Mongoose's casting, so `userId` must already be an `ObjectId`; it is, because it comes from the authenticated user document. The result lists every status, with `0` for the ones that have no tasks.

**JWT as stateless auth** — No refresh token for scope simplicity. For production: short-lived access tokens (15 min) + refresh token rotation stored in HttpOnly cookies.

**Due dates are calendar days, not moments** — The date picker sends a date-only string such as `2031-05-20`, and the API stores it as midnight UTC. The client treats that value as a day. `formatDueDate` prints it in UTC, so every viewer sees the day that was entered (formatting in the viewer's own time zone showed `19 May` west of UTC). The edit form reads the same stored day. A task is overdue only once the viewer's own today is past its due day (`isOverdue` compares `YYYY-MM-DD` strings), so a task due today stays on time until tomorrow in every time zone. The seed script creates its dates the same way.

### Security and request hardening

| Measure | Detail |
|---------|--------|
| JWT algorithm pinned | Tokens are signed and verified with HS256 only (`algorithms: ['HS256']`). Without that list, `jsonwebtoken` accepts HS256, HS384 and HS512 for a string secret, and a later move to asymmetric keys could open an algorithm-confusion hole. Tokens with `alg: none`, HS384 or HS512 (even signed with the real secret), a changed payload with the old signature, a wrong secret, an expired token and a not-yet-valid token all get `401`. |
| Fail-fast configuration | `assertServerEnv()` runs once at startup: `MONGODB_URI` and `JWT_SECRET` must exist, `PORT` must be valid, and in production the secret must not be the placeholder or shorter than 32 characters. A bad configuration stops the process instead of failing on the first login. It is not run on import, because the seed script needs the database URI but no JWT secret. |
| Password handling | bcrypt with 12 rounds. A login for an unknown email runs a hash of the same cost and returns the same message as a wrong password, so the message is identical and the response time is about the same. bcrypt reads only the first 72 bytes of a password, so registration rejects longer ones (counted in bytes, since one character can take up to 4) instead of truncating them silently. |
| Request limits | JSON bodies over 16 kb get `413`. Titles, descriptions, names, search text, registration passwords, `page` and `limit` have upper bounds in the Zod schemas, and the model repeats the title and description limits for any code path that skips the validators. |
| Injection | Zod checks types before anything reaches a query, so an operator object such as `{ "$gt": "" }` in `email` fails validation. The search text is escaped before it becomes a regex. |
| CORS | One allowed origin (`CLIENT_ORIGIN`) and no credentials. The JWT travels in the `Authorization` header, not a cookie, so browsers never need to send credentials cross-origin. |
| Response headers | `x-powered-by` is disabled. |
| Error handler | Every error leaves as the JSON envelope. Status codes outside 4xx/5xx are replaced with 500. Unexpected failures are logged. In production a 5xx message is generic and there is no `stack`. A response that has already started is handed to Express's default handler instead of being written twice. |

### Client architecture

- **Auth.** `AuthContext.ts` holds only the context object, `AuthProvider.tsx` holds the state, and `hooks/useAuth.ts` reads it. React fast refresh needs a component file to export only components, which is why they are three files. The session lives in `localStorage` under the keys `token` and `user`; `utils/session.ts` checks the stored shape when the app starts and clears anything malformed, so what is stored and what the app believes cannot disagree.
- **HTTP.** An Axios request interceptor adds the token. A response interceptor clears the session and redirects to `/login` when a protected request returns 401 (expired or invalid token). A failed sign-in is also a 401, but it stays on the login form and shows the server's message. `getApiErrorMessage` prefers the server's per-field validation messages, because the envelope message of a 422 is only "Validation failed".
- **Task data.** All API state is managed in the `useTasks` hook to keep pages thin. `fetchTasks` has a stable identity: it reads the current filters through a ref, so the page can fetch once on mount without a lint override. Starting a request aborts the previous one with an `AbortController`, and unmounting aborts the last one, so a slow response can't overwrite newer results or touch state that is gone.
- **Search and filters.** The search box keeps its own text and reports it to the page after a 300 ms pause, so typing `task 07` sends one request instead of seven. The controls are never disabled while a request runs, because disabling a focused input blurs it and drops the rest of the user's typing. Only the first load shows a "Loading…" placeholder. Later loads keep the previous results on screen, dimmed and not clickable, with `aria-busy` set, so the list doesn't jump while typing.
- **Task form.** The modal checks the title and description limits before sending, using constants that mirror the server's. When a save fails, the message is shown inside the modal (the dashboard banner sits under the backdrop). Opening or closing the modal clears the previous error.
- **Types.** Status and priority values live in one `as const` list each in `constants/task.ts`. The label maps are `Record<TaskStatus, string>` and `Record<TaskPriority, string>`, so adding a value without a label fails `tsc`. Values coming from `<select>` elements go through type guards instead of `as` casts.

### Trade-offs worth knowing

**Undated tasks sort first** — A task without a due date stores `dueDate: null`, and MongoDB sorts `null` before any date. With `sortOrder=asc` (the default) undated tasks therefore come before the earliest dated task, and with `desc` they come last. Putting them last in both directions would need an extra sort key, so this was left as is.

**Due dates have no time of day** — Because a due date is a calendar day, the overdue flag follows the viewer's own calendar. Two users in different time zones can disagree for a few hours about whether the same task is overdue.

**Search is not indexed** — The regex search can't use an index, so after the index narrows the query to the caller's tasks (and the status and priority filters), MongoDB checks the text of each remaining task. That is fine for a personal task list. A search index (Atlas Search, or `$text` with whole-word matching) is the first thing to change if lists grow large.

### Accepted dependency risks

`npm audit` was run on 2026-12-29. Every fix below is a major upgrade that was left out on purpose, and none of the advisories is reachable in the way this code uses the package.

- **`zod` 3.23.8, server (GHSA-mrhx-c7xc-m3w5, high).** A very large array checked by an array schema without a length limit can exhaust memory. No schema in `server/src/validators` uses an array, and `express.json` rejects bodies over 16 kb. The fix is Zod 4, which removes `errorMap`, `required_error` and `invalid_type_error`; the validators use all three, so every schema needs a pass first.
- **`mongodb` driver 6.20.0 through `mongoose` 8.24.15, server (GHSA-qmhq-mh7j-xr7c, GHSA-77w5-j825-v4qm and GHSA-c5cf-gf4q-92vj; `npm audit` rates the package critical).** The first affects `mongodb+srv://` connection strings only and needs control of the DNS answers the server receives. The second affects only applications that set `timeoutMS`. The third affects only applications that combine OIDC callbacks with an `ENVIRONMENT` setting. The code uses none of those, and `.env.example` uses a plain `mongodb://` URI. If you point `MONGODB_URI` at an Atlas `mongodb+srv://` string, the first one applies in principle; use Atlas's standard (non-SRV) connection string or upgrade. The fix is Mongoose 9 with driver 7.8 or newer, which needs Node 20.19 or newer.
- **Client dev tooling only.** `npm audit --omit=dev` reports 0 vulnerabilities for the client. The full audit lists 7 moderate findings, all in the `typescript-eslint` (8.72 and older) chain through `minimatch` (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). That code runs only when linting this repository's own files. The fix, typescript-eslint 8.79, depends on `eslint-visitor-keys` 5, which declares Node 20.19 or newer. typescript-eslint therefore stays at 8.55.0, which keeps the toolchain's declared minimum at Node 20.9.
- **ESLint 9.39.5.** It is the last 9.x release, and the npm registry marks it "no longer supported", so `npm ci` prints a deprecation warning. Moving to ESLint 10 is a major upgrade and was left for its own change.

---

## Known Limitations / What's Left

| Item | Note |
|------|------|
| Refresh tokens | Only access tokens. Would add refresh + HttpOnly cookie in production. |
| Rate limiting | No `express-rate-limit`. Would add per-IP and per-user limits in production. |
| Helmet / security headers | Omitted for brevity. `helmet()` would be first middleware added for production. |
| Graceful shutdown | No `SIGTERM` handler: stopping the process doesn't wait for in-flight requests or close the MongoDB connection. |
| Test suite | No automated tests written. Would use Vitest + Supertest; `app.js` already exports the app without opening a port for that. |
| CI | No pipeline. The commands under [Verifying a checkout](#verifying-a-checkout) are run by hand. |
| Dependency advisories | Listed with their scope under Engineering Notes → Accepted dependency risks. |
| File uploads / attachments | Out of scope. |
| Email verification | Out of scope. |
| TypeScript on server | Server uses ESM JavaScript. Would migrate to TypeScript in a production codebase. |
