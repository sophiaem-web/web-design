# Daymark — Requirements Contract and API Contract

This document is the contract for the Experiment 4 individual project. Part A describes the app from the user's point of view (what the user wants, what the app must do, and how it will be checked). Part B fixes the REST interface, validation rules and data model that the Vue front end and Express back end both rely on.

---

## Part A — User requirements contract

### A1. Purpose and stack

Build a single-user to-do app that runs locally and is used in a browser to keep track of personal tasks.

- **Front end:** Vue 3 single-page application (SPA), task state managed with **Pinia**.
- **Back end:** **Express** REST API.
- **Persistence:** a **SQLite** database file on disk.
- **Language:** the interface, validation and error messages, README, code comments and checklist are all in **English**.
- **Scope:** one list for one person; no accounts, login, sharing, deadlines or priorities.

### A2. Functional requirements

| ID | Requirement | How the app satisfies it | How it is checked |
| --- | --- | --- | --- |
| R1 | See all tasks in one list | One list on the main panel, newest first | Create three tasks and count the rows |
| R2 | Add a task with a title | Composer input + **Add task** button; Enter also submits | Add "Draft the Web Design report" |
| R3 | New tasks start active | `POST /api/tasks` inserts `completed = 0`; the UI shows **Active** | Check the status label of every new row and `completed: false` in the API |
| R4 | Rename a task | Pencil button opens an inline editor with **Save** / **Cancel**; Enter saves, Escape cancels | Rename "Draft…" to "Polish the Web Design report" |
| R5 | Mark a task complete or active again | Circular checkbox toggles the state in both directions | Complete, reactivate and complete the same task |
| R6 | Delete a task | Trash button removes the task after server confirmation | Delete "Buy oat milk and coffee" |
| R7 | Switch All / Active / Completed without reloading | Pinia getter `filteredTasks` derives the visible list; the page is never reloaded | Check the three tabs against known statuses |
| R8 | Blank or whitespace-only title shows a message and leaves the list unchanged | Client rejects it before any request; server also answers `400` and inserts/updates nothing | Submit spaces in the composer and in the rename editor; call the API directly |
| R9 | If saving fails, tell the user what happened and keep the last saved task state visible | Store updates only after a successful response; error banner explains the failure; editor closes to show the saved title | Stop Express, attempt a rename, inspect banner and row |
| R10 | Empty list shows a short message | Empty-state illustration + message for the current filter | Load with no rows; check "A fresh page." |
| R11 | After refresh or server restart, titles and completion states are saved; deleted tasks stay deleted | SQLite file + reload from `GET /api/tasks` on startup | Refresh, stop/restart Express, reload and compare |
| R12 | Titles are limited to 120 characters and surrounding whitespace is cleaned | Shared rule on client and server: trim, collapse whitespace, 1–120 characters | Automated boundary test (120 accepted, 121 rejected) |

### A3. Error and empty-state messages

| Situation | Where it appears | Exact message (English) |
| --- | --- | --- |
| Blank title in composer | Inline under the input | `A task needs a title. Nothing was changed.` |
| Blank title in rename editor | Inline under the input; editor stays open | `A task needs a title. Nothing was changed.` |
| API receives blank title | JSON `400` | `{"error":"Title cannot be blank."}` |
| Rename fails (server stopped) | Error banner above the list | `That change was not saved` / `Couldn't rename “<title>”. Could not reach the server. Make sure the API is running on port 3000, then try again. The last saved title is still shown.` |
| Add / toggle / delete fails | Error banner | `That change was not saved` + an action-specific sentence, followed by `Your saved list is unchanged.` / `The task was left as it was.` / `The task is still in your list.` |
| Initial list cannot be loaded | Main panel | `We couldn’t load your tasks.` + connection explanation + **Try again** button |
| No tasks at all | Main panel | `A fresh page.` + a one-sentence explanation |
| Active filter is empty while completed tasks exist | Main panel | `Nothing left to do.` |
| Completed filter is empty | Main panel | `Nothing checked off yet.` |

### A4. Acceptance scenario (from the manual)

1. Create three tasks. They appear in one list and all start active.
2. Rename one task; mark a different task complete. Its title is struck through, its status reads Completed, and the progress panel updates.
3. Switch to **Active**: exactly the two active tasks remain. Switch to **Completed**: only the completed task remains. Switch back to **All**: all three are shown. No page reload occurs.
4. Mark the completed task active again (counters return to 3 active / 0 completed), then complete it once more.
5. Delete a different task. It disappears and the counters decrease.
6. Refresh the browser. Titles, completion states and the deletion are preserved.
7. Stop and restart Express, then reload. The same state is preserved.
8. Submit a blank/whitespace-only title. A message appears and the list and counters are unchanged.
9. With the page open, stop Express and try to rename a task. An error explains that the server cannot be reached, the last saved title remains visible, and the list/counters do not change. Restart Express and retry: the rename succeeds.

---

## Part B — REST API contract

### B1. Conventions

- **Base URL (development):** `http://localhost:3000` — the Vue app calls `/api/...` and Vite proxies it.
- **Base URL (production build):** `http://localhost:3000` — Express serves both `/api/...` and the built SPA.
- **Content type:** requests and responses are JSON (`Content-Type: application/json`), except `204 No Content`.
- **Field names:** camelCase in JSON (`createdAt`, `updatedAt`); snake_case inside SQLite.
- **Booleans:** `completed` is a JSON boolean (`true`/`false`); SQLite stores `0`/`1` and the repository converts it.
- **Timestamps:** UTC ISO-8601 strings generated by SQLite, for example `2026-12-17T03:54:59.462Z`.
- **Ordering:** `GET /api/tasks` returns newest first (`ORDER BY id DESC`).
- **Errors:** every non-2xx response has the shape `{ "error": "<human-readable English message>" }`. There are no stack traces in responses.
- **Body size limit:** 16 KB.

Task object:

```json
{
  "id": 1,
  "title": "Finalise the Web Design report",
  "completed": false,
  "createdAt": "2026-12-17T03:54:59.462Z",
  "updatedAt": "2026-12-17T03:55:16.416Z"
}
```

### B2. Endpoint summary

| Method | Path | Purpose | Success | Common errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Liveness check | `200` | — |
| `GET` | `/api/tasks` | List every task, newest first | `200` | — |
| `POST` | `/api/tasks` | Create an active task | `201` + `Location` | `400` |
| `PATCH` | `/api/tasks/:id` | Rename and/or change completion | `200` | `400`, `404` |
| `DELETE` | `/api/tasks/:id` | Delete a task permanently | `204` | `400`, `404` |

Unsupported methods on these paths return `404` with the standard JSON error shape.

---

### B3. `GET /api/health`

Response `200`:

```json
{ "status": "ok", "service": "daymark-api" }
```

---

### B4. `GET /api/tasks`

Returns all tasks, newest first.

Response `200`:

```json
{
  "count": 2,
  "data": [
    {
      "id": 2,
      "title": "Book a dentist appointment",
      "completed": true,
      "createdAt": "2026-12-17T03:54:59.929Z",
      "updatedAt": "2026-12-17T03:55:08.092Z"
    },
    {
      "id": 1,
      "title": "Finalise the Web Design report",
      "completed": false,
      "createdAt": "2026-12-17T03:54:59.462Z",
      "updatedAt": "2026-12-17T03:55:16.416Z"
    }
  ]
}
```

Empty database: `200 { "count": 0, "data": [] }`.

The response carries an `ETag`; conditional requests are handled by Express (a `304` may be returned when nothing changed).

---

### B5. `POST /api/tasks`

Creates a task. New tasks are always active (`completed: false`); any `completed` value in the body is ignored.

Request body:

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `title` | string | yes | After `trim()` and collapsing internal whitespace runs to one space: 1–120 characters. Leading/trailing whitespace is removed. |

```json
{ "title": "  Draft   the lab report \n " }
```

Success `201 Created`:

- Header `Location: /api/tasks/3`
- Body:

```json
{
  "data": {
    "id": 3,
    "title": "Draft the lab report",
    "completed": false,
    "createdAt": "2026-12-17T03:58:41.102Z",
    "updatedAt": "2026-12-17T03:58:41.102Z"
  }
}
```

Errors:

| Status | Condition | Body |
| --- | --- | --- |
| `400` | Body is not a JSON object / missing title / title not a string | `{"error":"Title must be a string."}` or `{"error":"Request body must be a JSON object."}` |
| `400` | Title is empty after cleaning (empty, spaces, tabs, newlines) | `{"error":"Title cannot be blank."}` |
| `400` | Cleaned title is longer than 120 characters | `{"error":"Title must be 120 characters or fewer."}` |
| `400` | Malformed JSON syntax | `{"error":"Request body must be valid JSON."}` |
| `413` | Body larger than 16 KB | `{"error":"Request body is too large."}` |

A rejected request never changes the stored list.

---

### B6. `PATCH /api/tasks/:id`

Partially updates one task. Send only the fields that change.

Path parameter:

| Parameter | Rules |
| --- | --- |
| `id` | Positive integer written in base 10, with no sign, spaces or leading zero (`1`, `42`). Otherwise `400`. |

Request body fields (at least one required; no other fields are allowed):

| Field | Type | Rules |
| --- | --- | --- |
| `title` | string | Same cleaning and length rules as `POST`. |
| `completed` | boolean | `true` marks the task complete; `false` returns it to active. Strings such as `"true"` are rejected. |

Examples:

```json
{ "title": "Polish the Web Design report" }
```

```json
{ "completed": true }
```

```json
{ "title": "Two", "completed": true }
```

Success `200 OK`:

```json
{
  "data": {
    "id": 1,
    "title": "Polish the Web Design report",
    "completed": true,
    "createdAt": "2026-12-17T03:54:59.462Z",
    "updatedAt": "2026-12-17T03:59:32.715Z"
  }
}
```

Notes:

- Fields that are not sent keep their stored values.
- `updatedAt` is refreshed on every successful update; `createdAt` never changes.
- Renaming does not change completion state, and completing does not change the title.

Errors:

| Status | Condition | Body (example) |
| --- | --- | --- |
| `400` | Id is not a positive integer | `{"error":"Task id must be a positive integer."}` |
| `400` | Body is not an object | `{"error":"Request body must be a JSON object."}` |
| `400` | Body is `{}` | `{"error":"Provide at least one field to update: title or completed."}` |
| `400` | Body contains another field (for example `priority`) | `{"error":"Unknown field \"priority\". Only title and completed can be updated."}` |
| `400` | `title` fails validation | `{"error":"Title cannot be blank."}` |
| `400` | `completed` is not a boolean | `{"error":"completed must be true or false."}` |
| `404` | Id is valid but no task has it | `{"error":"Task 999 was not found."}` |
| `400` | Malformed JSON | `{"error":"Request body must be valid JSON."}` |

A failed patch never partially updates the row.

---

### B7. `DELETE /api/tasks/:id`

Deletes one task permanently.

- Success: `204 No Content` with an empty body.
- `400` invalid id: `{"error":"Task id must be a positive integer."}`
- `404` task does not exist (including deleting the same task twice): `{"error":"Task 5 was not found."}`

---

### B8. Unknown routes and unexpected failures

| Situation | Status | Body |
| --- | --- | --- |
| Unknown `/api/...` route | `404` | `{"error":"Route GET /api/unknown was not found."}` |
| Unknown non-API route (built SPA present) | `200` | `client/dist/index.html` (SPA history fallback) |
| Unknown non-API route (development, no build) | `404` | `{"error":"Route GET /nope was not found."}` |
| Unhandled server error | `500` | `{"error":"Something went wrong on the server. Please try again."}` (details logged on the server only) |

---

### B9. Data model

SQLite table `tasks` (defined in `server/src/schema.sql`):

| Column | Type | Constraints | Meaning |
| --- | --- | --- | --- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Task identifier |
| `title` | `TEXT` | `NOT NULL`, `CHECK (length(trim(title)) BETWEEN 1 AND 120)` | Task title |
| `completed` | `INTEGER` | `NOT NULL DEFAULT 0`, `CHECK (completed IN (0, 1))` | `0` = active, `1` = completed |
| `created_at` | `TEXT` | `NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))` | Creation timestamp (UTC) |
| `updated_at` | `TEXT` | `NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))` | Last update timestamp (UTC) |

Index: `idx_tasks_completed ON tasks (completed)`.

Database settings: `PRAGMA journal_mode = WAL`, `PRAGMA foreign_keys = ON`. The file is created and the schema applied by `openDatabase()` in `server/src/db.js` on every start (`CREATE TABLE IF NOT EXISTS`). The database starts empty; no seed data is inserted.

Database integrity rules are a second line of defence behind the route validation: even a direct SQL insert of an empty title or a non-boolean completion value is rejected by SQLite.

---

### B10. Client–server mapping

| UI action | Pinia action | API request | On success | On failure |
| --- | --- | --- | --- | --- |
| Initial load / retry | `loadTasks()` | `GET /api/tasks` | Replace `tasks` with `data` | `loadError` shown with **Try again** |
| Add task | `addTask(title)` | `POST /api/tasks` | Prepend returned task; leave Completed filter | `error` banner; draft kept; list unchanged |
| Rename task | `renameTask(id, title)` | `PATCH /api/tasks/:id` `{ title }` | Replace that task with returned copy | `error` banner; editor closes; saved title shown |
| Toggle completion | `toggleTask(id)` | `PATCH /api/tasks/:id` `{ completed: !completed }` | Replace that task | `error` banner; checkbox unchanged |
| Delete task | `removeTask(id)` | `DELETE /api/tasks/:id` | Remove task from `tasks` | `error` banner; task remains |
| Switch filter | `setFilter(filter)` | none | `filteredTasks` getter recomputes | — |

---

## Part C — Client-side rules that mirror the contract

- `client/src/utils/validateTitle.js` implements the same trim/collapse/length rule as `server/src/validation.js`.
- Composer: `maxlength="120"` on the input, Enter submits, local validation runs before any request.
- Inline rename: Enter saves, Escape cancels, blank title keeps the editor open with an inline message.
- All interactive icon buttons carry descriptive `aria-label`s; the completion toggle exposes `role="checkbox"` and `aria-checked`; errors use `role="alert"`.
- Creating a task while the Completed filter is active switches the view to All after success, so the new active task is immediately visible.
