# Roadmap

Delivery sequence: audit → architecture → foundation → MVP modules → career/business modules → intelligence → testing → packaging → documentation.

The architecture and database documents describe intended functionality, not necessarily shipped behavior. The browser app is a frontend foundation; unimplemented areas show empty states rather than fabricated records.

## Phase 0 — Product and architecture

- [x] Product scope and intended architecture documented.
- [x] Reconcile status documentation with the current browser implementation.

## Phase 1 — Foundation (in progress)

- [x] Vite + React + TypeScript project configuration.
- [x] Responsive premium light-theme React shell and sectioned navigation.
- [x] Task create, complete, reopen, delete, filter and search flow.
- [x] Browser-local task and inbox-capture persistence prototype.
- [x] Overview with task-derived metrics and empty states for unconfigured domains.
- [x] Collapsible navigation groups for life, career, build, knowledge, intelligence, brand and finance areas.
- [x] Keyboard-driven command palette with navigation, search and task/capture actions.
- [x] Universal local capture for tasks, ideas, notes, goals, projects, resources, reminders and expense notes.
- [x] Module destinations disclose unimplemented workflows and integration state without demo records.
- [x] Tauri 2 shell and Rust command layer.
- [ ] SQLite database and migrations for all domain data; task/capture migrations and typed access are implemented.
- [ ] Typed data access and backup/restore.
- [ ] Native settings and application navigation persistence.

## Phase 2 — MVP modules

- [ ] Overview widgets backed by SQLite queries.
- [ ] Daily planner and focus blocks.
- [ ] Calendar with event CRUD.
- [ ] Tasks with subtasks, dependencies, list and kanban views.
- [ ] Goals, milestones and task linking.
- [ ] Projects, milestones, issues and time tracking.
- [ ] Notes, tags, search and attachment metadata.

Tasks and quick capture currently persist in browser local storage. The Planner displays saved task dates only. Other Phase 2 destinations are empty scaffolds, not complete CRUD workflows.

## Phase 3 — Career, business and portfolio

- [ ] Career timeline and certifications.
- [ ] Learning roadmaps, DSA tracker and skills matrix.
- [ ] Job tracker and interview preparation.
- [ ] Freelance clients, leads, proposals, invoices, payments and expenses.
- [ ] Portfolio profile and case studies.

## Phase 4 — Intelligence and AI

- [ ] Analytics derived from tracked activity.
- [ ] NVIDIA NIM configuration and streaming chat.
- [ ] Explicit context selection and secure provider-key storage.
- [ ] Human approval gate for any AI-proposed write.
- [ ] Daily briefing and automation logs.

## Phase 5 — Quality and delivery

- [x] Initial component and persistence tests for tasks, captures, navigation, command actions and empty-state integrity (11 passing).
- [ ] Broader unit, integration and accessibility tests for critical workflows.
- [ ] Keyboard and screen-reader accessibility checks.
- [ ] Security and data-loss review.
- [ ] Windows installer build and smoke test.
- [ ] Verify documentation, backup and restore, and offline behavior.

## Acceptance criteria

The MVP is complete only when the app launches on Windows, persists user data in SQLite across restarts, has working core modules and backups, has no dead controls or broken navigation, and passes its tests and Windows build. The AI and security claims in the architecture document must be verified before they are described as shipped.
