# Daymark — A Full-Stack To-Do App

**IN3288 Web Front-End Design · Experiment 4 (individual project)**

Daymark is a calm, local-first to-do list for one person. It is a **Vue 3 single-page application** whose task state lives in **Pinia**, backed by an **Express REST API** and a **SQLite database file**. You can add, rename, complete, reactivate and delete tasks, switch between **All / Active / Completed** views instantly, and your list survives a browser refresh and a server restart.

The interface, validation messages, comments and documentation are all in English.

![Daymark desktop view](docs/screenshots/04-renamed-completed.png)

---

## Contents

1. [Quick start](#quick-start)
2. [Requirements](#requirements)
3. [Available scripts](#available-scripts)
4. [Project structure](#project-structure)
5. [How the app works](#how-the-app-works)
6. [Requirements and API contract](#requirements-and-api-contract)
7. [Verification](#verification)
8. [Screenshots](#screenshots)
9. [Resetting the data](#resetting-the-data)
10. [Submitting the repository](#submitting-the-repository)
11. [Troubleshooting](#troubleshooting)

---

## Quick start

Requirements: **Node.js 22.13 or newer** (developed and tested on Node 22.23.4) and npm.

```bash
# 1. Install all workspaces (server, client and root tools)
npm install

# 2. Start the Express API (port 3000) and the Vite dev server (port 5173)
npm run dev
```

Open the address Vite prints — normally **http://localhost:5173**.

- `npm run dev` starts two processes: the API on `http://localhost:3000` and Vite on `http://localhost:5173`.
- Vite proxies every request that starts with `/api` to the Express server, so the browser only talks to one origin and there are no CORS settings to manage.
- If port 5173 is already taken by another project, Vite prints the next free port (for example `http://localhost:5174`). Open **that** address; the `/api` proxy still points to port 3000.
- The database file is created automatically at `server/data/daymark.db` on first start. The app starts with an empty list.

Stop both processes with `Ctrl+C`.

### Run the production build from one server

```bash
npm run build     # builds the Vue SPA into client/dist
npm start         # Express serves the API and the built SPA on http://localhost:3000
```

Open **http://localhost:3000**. This is also the mode used for the final check: one Express process serves both the REST API and the compiled front end.

### Run the API tests

```bash
npm test
```

This runs 12 integration tests against the real Express app with a fresh temporary SQLite database. See [Verification](#verification).

---

## Requirements

| Tool | Version | Notes |
| --- | --- | --- |
| Node.js | **>= 22.13.0** | Uses the built-in `node:sqlite` module, so there is **no native add-on to compile**. Node 22–24 prints a harmless `ExperimentalWarning` for SQLite. |
| npm | 10+ | Bundled with Node.js. |
| Browser | Any modern browser | Tested in Microsoft Edge (Chromium). |

Runtime dependencies:

| Package | Role |
| --- | --- |
| `vue` 3.5 | Single-page application framework |
| `pinia` 4 | Task state, filters, pending/error state |
| `vite` 8 + `@vitejs/plugin-vue` | Dev server, `/api` proxy and production build |
| `@fontsource-variable/fraunces`, `@fontsource-variable/manrope` | Locally bundled variable fonts (no Google Fonts request at runtime) |
| `express` 4 | REST API and static hosting of the built SPA |
| `node:sqlite` (built into Node) | Synchronous SQLite driver and database file |

No `.env` file is required. Optional overrides:

| Variable | Default | Used by |
| --- | --- | --- |
| `PORT` | `3000` | Express API |
| `DAYMARK_DB` | `server/data/daymark.db` | Absolute or relative path to the SQLite file |
| `VITE_API_BASE_URL` | `/api` | Front end; only needed if the API is hosted on another origin |

---

## Available scripts

Run these from the project root.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts Express (`node --watch`) and Vite together via `concurrently` |
| `npm run build` | Builds the Vue SPA into `client/dist` |
| `npm start` | Starts Express on port 3000; serves the built SPA if `client/dist/index.html` exists |
| `npm test` | Runs the server integration tests with `node --test` |

---

## Project structure

```
assignment 4/
├── client/                       # Vue 3 + Pinia SPA (Vite)
│   ├── index.html
│   ├── vite.config.js            # /api proxy -> http://localhost:3000
│   ├── public/favicon.svg
│   └── src/
│       ├── main.js               # createApp + Pinia + fonts + global CSS
│       ├── App.vue               # page shell: header, intro, workspace grid, footer
│       ├── assets/main.css       # design tokens, layout and component styles
│       ├── components/
│       │   ├── AppHeader.vue     # brand, date and "Local workspace" pill
│       │   ├── TaskComposer.vue  # add form + immediate blank-title validation
│       │   ├── FilterTabs.vue    # All / Active / Completed tabs with counters
│       │   ├── ErrorBanner.vue   # failed-save banner with dismiss button
│       │   ├── TaskList.vue      # loading, load-error, empty and list states
│       │   ├── TaskItem.vue      # checkbox, inline rename form, delete button
│       │   └── ProgressPanel.vue # completion ring, headline and stat grid
│       ├── stores/tasks.js       # Pinia store: state, getters, CRUD actions
│       ├── services/api.js       # fetch wrapper + friendly ApiError messages
│       └── utils/validateTitle.js# client-side title rules (mirror of server)
│
├── server/                       # Express + SQLite REST API
│   ├── src/
│   │   ├── server.js             # entry point: open DB, create app, listen, graceful shutdown
│   │   ├── app.js                # createApp(): middleware, routes, static SPA, error handlers
│   │   ├── db.js                 # openDatabase(): node:sqlite + WAL + schema initialisation
│   │   ├── schema.sql            # tasks table, CHECK constraints and index
│   │   ├── tasksRepository.js    # every SQL statement, row <-> JSON mapping
│   │   └── validation.js         # title cleaning/validation, positive id parsing
│   ├── test/api.test.js          # 12 API integration tests (node:test + supertest)
│   └── data/                     # daymark.db created at runtime (git-ignored)
│
├── docs/
│   ├── screenshots/              # evidence captured from the running app
│   └── verification-log.txt      # transcript of the end-to-end verification run
├── report/                       # Experiment 4 report (DOCX)
├── API_CONTRACT.md               # requirements contract + REST interface contract
├── TEST_CHECKLIST.md             # short manual verification checklist
├── package.json                  # npm workspaces + root scripts
├── package-lock.json
├── .gitignore                    # ignores node_modules, dist, database, .env, .workbuddy
└── README.md
```

The database file (`server/data/`), `node_modules/` and `.env*` files are ignored by Git, as required. The schema (`server/src/schema.sql`) and its initialisation code (`server/src/db.js`) are committed.

---

## How the app works

### Architecture at a glance

```
┌──────────────────────────── Browser ────────────────────────────┐
│  Vue components (TaskComposer, TaskItem, TaskList, FilterTabs)   │
│        │ user events / props                                     │
│        ▼                                                          │
│  Pinia store  client/src/stores/tasks.js                         │
│    state: tasks, filter, loading, error, pending                 │
│    getters: activeTasks, completedTasks, filteredTasks, counts   │
│        │ actions call                                            │
│        ▼                                                          │
│  API client  client/src/services/api.js  (fetch, JSON, ApiError) │
└───────────────────────────────┬──────────────────────────────────┘
                                │ HTTP  /api/tasks...
                     Vite proxy (dev) or same origin (production)
                                ▼
┌──────────────────────────── Express ─────────────────────────────┐
│  app.js middleware: request logger, express.json({ limit: 16kb })│
│  routes: GET /api/tasks, POST /api/tasks,                        │
│          PATCH /api/tasks/:id, DELETE /api/tasks/:id             │
│  validation.js: cleanTitle(), validateTitle(), parseTaskId()     │
│  tasksRepository.js: prepared SQL statements + row mapping       │
└───────────────────────────────┬──────────────────────────────────┘
                                ▼
               SQLite file  server/data/daymark.db
                    table: tasks (schema.sql)
```

### One task update, end to end

This is the path followed by a rename (the same pattern applies to adding, completing and deleting):

1. **Component** — `TaskItem.vue` opens an inline editor, keeps a local `draft`, and on submit calls `store.renameTask(task.id, draft)`.
2. **Pinia action** — `renameTask()` validates the title locally, records `pending[id] = 'rename'`, and calls `api.updateTask(id, { title })`. It does **not** change `tasks` yet.
3. **API client** — `services/api.js` sends `PATCH /api/tasks/:id` with a JSON body. Network failures and non-2xx responses become an `ApiError` with a user-safe message.
4. **Express route** — `app.js` parses the id, rejects unknown fields, re-validates `title`, and calls `repository.update(id, changes)`.
5. **Repository / SQLite** — `tasksRepository.js` reads the current row, applies only the supplied fields, runs a parameterised `UPDATE`, and returns the updated row mapped back to `{ id, title, completed, createdAt, updatedAt }`.
6. **Response** — Express answers `200 { "data": { ...task } }` (or a `400`/`404` JSON error).
7. **Back to the interface** — the action calls `replaceTask(payload.data)`, clears the pending flag, and the component closes the editor. If the request fails, `tasks` is untouched, the editor closes so the **last saved title stays visible**, and `error` is set for the banner.

### Key design decisions

- **Pessimistic UI updates.** The store only updates `tasks` after the API confirms a change. A failed request therefore cannot leave a phantom edit on screen; the saved list simply stays as it was while the banner explains what happened.
- **Filters are derived state.** `GET /api/tasks` returns the whole list once. Pinia getters (`filteredTasks`, `counts`) derive the All / Active / Completed views, so switching tabs is instant and never triggers a request.
- **Validation on both sides.** The browser blocks blank or over-long titles immediately; the server re-checks every request so curl/Postman calls cannot bypass the rules. The same cleaning rule trims and collapses whitespace on both sides.
- **Predictable errors.** Every API error has the shape `{ "error": "..." }`. The client maps a missing API (or an empty 5xx from the dev proxy) to one actionable connection message.
- **No native dependencies.** SQLite comes from `node:sqlite`, so `npm install` needs no compiler or prebuilt binary.
- **Accessible controls.** The completion toggle is a controlled `role="checkbox"` button with `aria-checked`; icon buttons have labels; errors use `role="alert"`; focus returns to the rename button after editing; the layout respects reduced-motion settings.

---

## Requirements and API contract

The complete contract is in **[API_CONTRACT.md](API_CONTRACT.md)**. In summary:

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Liveness check | `200 { "status": "ok", "service": "daymark-api" }` |
| `GET` | `/api/tasks` | List all tasks, newest first | `200 { "data": [...], "count": n }` |
| `POST` | `/api/tasks` | Create a task; it starts active | `201 { "data": {...} }` + `Location` |
| `PATCH` | `/api/tasks/:id` | Rename and/or change `completed` | `200 { "data": {...} }` |
| `DELETE` | `/api/tasks/:id` | Permanently delete a task | `204` (empty body) |

Task shape:

```json
{
  "id": 1,
  "title": "Finalise the Web Design report",
  "completed": false,
  "createdAt": "2026-12-17T03:54:59.462Z",
  "updatedAt": "2026-12-17T03:55:16.416Z"
}
```

Validation rules: `title` must be a string; after trimming and collapsing whitespace it must contain **1–120 characters**. `completed` must be a boolean. `PATCH` requires at least one of `title` or `completed`, and rejects unknown fields. Ids must be positive integers.

---

## Verification

### Automated API tests

```bash
npm test
```

Result on the submitted code: **12 tests, 12 passed, 0 failed**. The suite covers:

- empty list and health check;
- creating a task with trimmed, single-line title; default `completed: false`;
- rejecting missing, blank, whitespace-only and non-string titles without changing the list;
- the 120-character boundary (120 accepted, 121 rejected);
- rename, complete/uncomplete in both directions, and updating title + status together;
- invalid patch bodies, unknown fields, bad ids and missing ids;
- delete (`204`), deleting twice (`404`) and the remaining list;
- malformed JSON and unknown routes returning JSON errors;
- closing the database and reopening the same file: titles, completion states and deletion persist.

### Browser verification (contract steps)

An end-to-end run in Microsoft Edge exercised the exact steps from the manual: create three tasks, rename one, complete one, check all three filters, reactivate, complete again, delete a different task, refresh the browser, stop and restart Express, try a blank title, stop Express while the page is open and attempt a rename, then restart and retry. All **18 UI/API checkpoints passed**. The transcript is in [docs/verification-log.txt](docs/verification-log.txt). A short manual checklist is in [TEST_CHECKLIST.md](TEST_CHECKLIST.md).

### Quick API checks (optional)

With the API running on port 3000:

```bash
curl http://localhost:3000/api/tasks

curl -i -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"   "}'
# HTTP/1.1 400 Bad Request
# {"error":"Title cannot be blank."}

curl -i -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Read the contract"}'

curl -i -X PATCH http://localhost:3000/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'

curl -i -X DELETE http://localhost:3000/api/tasks/1
# HTTP/1.1 204 No Content
```

---

## Screenshots

All screenshots in `docs/screenshots/` were captured from the running app (1440 × 1000 desktop unless noted).

| File | Shows |
| --- | --- |
| `01-empty.png` | Empty list message and zeroed counters |
| `02-three-tasks.png` | Three newly created active tasks |
| `03-edit-mode.png` | Inline rename editor with Save/Cancel |
| `04-renamed-completed.png` | Renamed task, one completed, progress 33% |
| `05-filter-active.png` | Active filter (2 of 3 tasks) |
| `06-filter-completed.png` | Completed filter (1 of 3 tasks) |
| `07-after-restart.png` | State after refresh and Express restart (2 tasks) |
| `08-blank-title.png` | Blank-title message with the list unchanged |
| `09-server-down.png` | Rename while Express is stopped: error banner + last saved title |
| `10-recovered.png` | Rename retried successfully after restart |
| `11-mobile.png` | Responsive layout at 390 × 844 |
| `12-load-error.png` | Initial-load error state with a Retry button when the API is offline |

---

## Resetting the data

1. Stop the API (`Ctrl+C`).
2. Delete `server/data/daymark.db` (and any `daymark.db-wal` / `daymark.db-shm` files beside it).
3. Start the API again — `schema.sql` recreates an empty `tasks` table.

The `server/data/` folder is git-ignored, so the runtime database is never committed.

---

## Submitting the repository

The project folder is a Git repository with a tagged submission commit.

```bash
git status
git log --oneline --decorate
git tag -n
```

Before handing in, create an empty **Gitee** repository and push the code and tags:

```bash
git remote add origin https://gitee.com/<your-account>/<repo-name>.git
git push -u origin main
git push origin v1.0-exp4
```

Then add the Gitee URL and tag (`v1.0-exp4`) to the report's Code section. The runtime database, `node_modules/` and `.env` files are excluded by `.gitignore`; `schema.sql`, the initialisation code, tests and docs are included.

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Port 3000 is already in use` | Another process is using the API port. Stop it, or start with `PORT=4000 npm start` (and point the Vite proxy at the new port). On Windows PowerShell: `$env:PORT=4000; npm start`. |
| Vite says `Port 5173 is in use, trying another one...` | Another dev server is running. Open the URL Vite prints (for example `http://localhost:5174`); the `/api` proxy still targets port 3000. |
| Page shows “We couldn’t load your tasks.” | Express is not running on port 3000. Start it with `npm run dev` or `npm start`, then click **Try again**. |
| Banner says “Could not reach the server…” after a change | Express was stopped or crashed. The list shown is the last saved state. Restart Express and repeat the action. |
| `ExperimentalWarning: SQLite is an experimental feature` | Node 22–24 notice for `node:sqlite`; it is not an error. |
| `Cannot find module 'express'` or `'vue'` | Dependencies are missing: run `npm install` in the project root. |
| Port 3000 serves an old version of the page | You changed front-end code after `npm run build` (or run `npm start` without rebuilding). Run `npm run build` again, or use `npm run dev` for live reload. |
| Blank page after `npm start` before building | `npm run build` has not been run, so only the API is available. Use `npm run dev` or build first. |
| SQLite says the database is locked | Another API process is still using the same file (for example a leftover `node --watch`). Stop the duplicate process and restart. |

---

## License

MIT — free to use for coursework and practice.
