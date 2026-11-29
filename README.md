# DM STUDIO

**Personal desktop operating system — goals, tasks, projects, career, freelance, knowledge and AI in one local-first Windows application.**

DM Studio is an application in active development. The browser app includes a premium warm taupe light-theme workspace shell, a real-data Overview with locally saved widget layout controls, a task-linked focus timer, task management, local inbox capture, a keyboard-driven command palette, and direct links to the configured portfolio, LinkedIn, and GitHub profiles. Focus timing is temporary and is not included in session history. Unimplemented modules start empty and disclose their current state; no fictional tasks, projects, goals, events, or analytics are seeded. Tauri, Rust, SQLite, and provider-connected AI are not implemented. See [PROGRESS.md](./PROGRESS.md) for current status.

---

## Product principles

These are product requirements for the finished application, not claims about the current prototype.

1. **Local-first.** Store user data on the user's machine and keep core workflows usable offline.
2. **Honest data.** Derive live metrics from user records; never seed fictional workspace content.
3. **No dead buttons.** Every visible control performs real work or is explicitly disabled with a reason.
4. **Real metrics.** Derive dashboard metrics from persisted user data.
5. **Human-approved AI.** Require explicit approval before applying any AI-proposed write.
6. **Protect secrets.** Keep provider credentials out of the webview.
7. **Typed end to end.** Validate boundaries and keep TypeScript and Rust interfaces typed.

---

## Target technology stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Tauri 2 (Rust) |
| UI | React 18 + TypeScript 5.7 + Vite 6 |
| Styling | Tailwind CSS 3.4 + shadcn/ui + Radix UI |
| State | Zustand 5 |
| Routing | React Router 6 |
| Forms | React Hook Form + Zod |
| Database | SQLite (rusqlite, bundled) + Drizzle ORM (`sqlite-proxy`) |
| Charts | Recharts |
| AI | NVIDIA NIM (OpenAI-compatible API) |
| Tests | Vitest + Testing Library |

---

## Getting started

Run the frontend with `npm install` followed by `npm run dev`; Vite serves it at `http://127.0.0.1:1420`. The desktop command `npm run tauri:dev` is not available until the Tauri project is implemented.

See [DEVELOPMENT.md](./DEVELOPMENT.md) for prerequisites, scripts, database workflow and troubleshooting.

---

## Project layout

```
DM STUDIO/
├── src/
│   ├── App.tsx              App shell, navigation and task/capture workflows
│   ├── pages/               Overview, Tasks and module destinations
│   ├── lib/                 Navigation metadata and browser-local persistence
│   └── index.css            Responsive light design system
├── src-tauri/               Planned Tauri 2 desktop shell and Rust core
└── .vscode/tasks.json       Dev server, test and production build tasks
```

The desktop app persists tasks and captures in SQLite through Tauri. The browser build keeps the same data in local storage as a fallback and can migrate browser records into SQLite on first desktop launch.

---

## Documentation

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Layering, process model, data flow, security model |
| [ROADMAP.md](./ROADMAP.md) | Delivery phases and acceptance criteria |
| [DATABASE.md](./DATABASE.md) | Schema reference, relationships, migration policy |
| [DEVELOPMENT.md](./DEVELOPMENT.md) | Setup, scripts, conventions, troubleshooting |
| [CHANGELOG.md](./CHANGELOG.md) | Version history |
| [PROGRESS.md](./PROGRESS.md) | Current build status |

---

## License

Private project. All rights reserved.
