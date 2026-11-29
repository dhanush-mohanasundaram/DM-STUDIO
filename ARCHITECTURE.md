# Architecture

> This document describes the target architecture. The current prototype is frontend-only and stores tasks in browser local storage; the Tauri and Rust layers below have not been implemented.

## 1. Process model

DM Studio is a two-process application.

```
┌──────────────────────────────────────────────────────────────┐
│ WebView (React + TypeScript)                                │
│  • UI rendering, routing, form validation, state management │
│  • No direct filesystem or database access                   │
│  • No API keys, no secrets                                  │
└───────────────────────────┬──────────────────────────────────┘
                            │  Tauri IPC (invoke)
                            │  typed JSON payloads
┌───────────────────────────▼──────────────────────────────────┐
│ Rust core (Tauri)                                            │
│  • SQLite connection (rusqlite, bundled)                    │
│  • Migration runner (embedded SQL)                          │
│  • Backup / restore                                          │
│  • OS credential store for AI provider keys                 │
│  • NVIDIA NIM HTTP client (streaming)                       │
└──────────────────────────────────────────────────────────────┘
```

The frontend never opens a database file and never holds a secret. It asks the Rust core to execute SQL and receives plain JSON rows.

## 2. Layers

### Presentation (`src/pages`, `src/components/layout`)

Route-level modules and the application shell. Pages own layout and orchestration; they delegate data access to hooks and stores.

### State (`src/store`)

Zustand stores hold *UI and session* state: theme, sidebar state, command palette visibility, active filters, the AI approval queue. Durable domain data is **not** duplicated into stores — it is queried from SQLite and cached in TanStack-style local component state.

### Data access (`src/lib/db`)

- `schema.ts` — Drizzle table definitions mirroring the SQL migrations.
- `client.ts` — a `drizzle-orm/sqlite-proxy` driver that forwards SQL and positional `?` parameters to the Rust `db_execute` command.
- `queries/` — typed query helpers used by pages.

### Rust core (`src-tauri/src`)

| Module | Responsibility |
| --- | --- |
| `lib.rs` | Tauri builder, plugin registration, managed state |
| `commands.rs` | IPC surface (`db_execute`, `db_batch`, `db_migrate`, `db_backup`, `db_restore`, `db_stats`) |
| `db.rs` | Connection lifecycle, parameter binding, transactions, migrations, backup/restore |
| `error.rs` | Single serializable error type surfaced to the UI |

## 3. Data flow

```
User action
   │
   ▼
React Hook Form + Zod validation
   │
   ▼
Drizzle query helper (src/lib/db/queries)
   │
   ▼
drizzle-orm sqlite-proxy driver
   │  invoke('db_execute', { sql, params })
   ▼
Rust: db_execute → rusqlite prepared statement → rows as JSON
   │
   ▼
Drizzle maps rows → typed objects → React state → render
```

Writes that must be atomic use `db_batch`, which runs the statements inside a single SQLite transaction and rolls back on the first failure.

## 4. Database strategy

- **Engine:** SQLite via `rusqlite` with the `bundled` feature — no system SQLite dependency, identical behaviour on every machine.
- **Pragmas:** `journal_mode=WAL` (concurrent reads during writes), `foreign_keys=ON`, `busy_timeout=5000`.
- **Migrations:** plain `.sql` files in `src-tauri/migrations/`, embedded into the binary by `build.rs` and applied in filename order on launch. Applied migrations are recorded in `__dm_migrations`.
- **Identifiers:** TEXT UUIDs generated in the application layer, so records can be created offline and merged later without coordination.
- **Timestamps:** ISO-8601 UTC strings (`YYYY-MM-DDTHH:MM:SS.sssZ`) stored as TEXT for readability and lexicographic ordering.
- **Soft deletion:** primary entities carry `deleted_at`; queries filter on it rather than issuing destructive deletes.

## 5. AI architecture

```
User prompt
   │
   ▼
Context selector (explicit user-selected entities only)
   │
   ▼
NVIDIA NIM chat completion (streaming, OpenAI-compatible)
   │
   ▼
Response renderer (markdown + GFM)
```

**Approval gate.** The model may emit a structured *action proposal* (create task, update goal, add note, …). A proposal is persisted to `ai_action_proposals` with status `pending`. Nothing is written to the domain tables until the user explicitly approves it in the AI Command Center. Rejected proposals are retained for auditability.

**Secrets.** The NVIDIA NIM API key is entered in Settings and stored through the Rust side in the OS credential store. The frontend only ever receives a boolean `hasApiKey` flag and the non-secret provider metadata.

## 6. Security model

| Concern | Control |
| --- | --- |
| SQL injection | All statements are prepared with bound parameters; string interpolation is never used for values |
| Arbitrary SQL from the webview | The webview is the only IPC caller and the database is local; the command surface is intentionally narrow |
| Secret leakage | API keys live in the OS credential store; `.env` is git-ignored; the frontend never receives key material |
| Tauri permissions | `src-tauri/capabilities/default.json` grants only the permissions the app uses |
| Content Security Policy | Restricted to `'self'` plus the IPC scheme in `tauri.conf.json` |
| XSS | React escapes by default; AI markdown is rendered through `react-markdown` with `remark-gfm` and no raw HTML |
| Data loss | Automatic backup before destructive operations; manual backup/restore in Settings |

## 7. Offline behaviour

The application has no runtime dependency on a network service. The only network call is to NVIDIA NIM, and that subsystem degrades gracefully: when no key is configured or the host is offline, the AI surfaces an explicit error and every other module continues to work against the local database.

## 8. Performance targets

- Initial render to interactive: < 2 s on a mid-range laptop.
- Dashboard metric queries: < 100 ms with the standard dataset.
- List views: paginated at 50 rows with server-side (SQL) filtering and search.
- Database writes are batched where multiple rows are affected.
