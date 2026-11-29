# Database

> This document describes the target SQLite schema. No runtime database or migrations have been implemented in the current frontend prototype.

## Engine

SQLite, bundled into the application through `rusqlite`'s `bundled` feature. No system SQLite installation is required.

## Conventions

| Concern | Convention |
| --- | --- |
| Primary key | `id TEXT PRIMARY KEY` — UUID v4 generated in the application layer |
| Timestamps | `created_at`, `updated_at` as ISO-8601 UTC TEXT |
| Soft deletion | `deleted_at TEXT` on primary entities; queries filter `deleted_at IS NULL` |
| Booleans | `INTEGER` constrained to `0` / `1` |
| Money | `INTEGER` minor units (paise/cents) — never floating point |
| Enumerations | `TEXT` with a `CHECK` constraint |
| JSON | Only for genuinely unstructured payloads; primary structured data uses real columns |
| Foreign keys | `ON DELETE CASCADE` for owned children, `ON DELETE SET NULL` for optional references |
| Indexes | Every foreign key and every commonly filtered column is indexed |

## Entity relationship summary

```
goals ──< goal_milestones
  │
  └──< tasks ──< task_subtasks
        │  └──< task_dependencies (task ↔ task)
        │
        └──< projects ──< project_milestones
                    ├──< project_issues
                    └──< time_entries

events ──< routine_logs >── routines
notes ──< note_tags >── tags
notes ──< attachments

roadmaps ──< roadmap_modules ──< roadmap_topics ──< roadmap_resources

skills ──< skill_evidence
dsa_problems ──< dsa_attempts

applications ──< application_events
applications ──< interviews ──< interview_feedback

clients ──< leads
clients ──< proposals ──< invoices ──< payments
clients ──< projects
expenses

portfolio_profile ──< portfolio_projects
portfolio_profile ──< experiences
portfolio_profile ──< certifications
portfolio_profile ──< achievements

conversations ──< chat_messages
ai_provider_settings
ai_action_proposals ──> (pending | approved | rejected | executed)
automations ──< automation_logs
dashboard_widgets
user_settings
```

## Table reference

### Core workspace

| Table | Purpose | Key columns |
| --- | --- | --- |
| `user_settings` | Single-row application preferences | `theme`, `week_start`, `daily_goal`, `focus_minutes` |
| `dashboard_widgets` | Per-widget visibility, order and size | `widget_key`, `visible`, `position`, `size` |
| `tasks` | The universal work item | `title`, `description`, `status`, `priority`, `due_at`, `goal_id`, `project_id`, `parent_task_id` |
| `task_subtasks` | Checklist items belonging to a task | `task_id`, `title`, `completed` |
| `task_dependencies` | Blocking relationships between tasks | `task_id`, `depends_on_task_id` |
| `goals` | Outcome-oriented objectives | `title`, `category`, `status`, `progress`, `parent_goal_id`, `target_date` |
| `goal_milestones` | Checkpoints under a goal | `goal_id`, `title`, `due_at`, `completed` |
| `projects` | Container for related work | `name`, `status`, `priority`, `start_date`, `target_date`, `client_id` |
| `project_milestones` | Delivery checkpoints | `project_id`, `title`, `due_at`, `completed` |
| `project_issues` | Bugs and blockers | `project_id`, `title`, `severity`, `status` |
| `time_entries` | Time tracked against a project | `project_id`, `task_id`, `started_at`, `ended_at`, `duration_minutes` |
| `events` | Calendar entries | `title`, `starts_at`, `ends_at`, `all_day`, `type` |
| `routines` | Recurring habits | `title`, `cadence`, `target_count` |
| `routine_logs` | Completion records for routines | `routine_id`, `completed_on`, `count` |

### Knowledge

| Table | Purpose |
| --- | --- |
| `notes` | Long-form notes with optional pinning |
| `tags` | Reusable labels |
| `note_tags` | Many-to-many note/tag link |
| `attachments` | File metadata attached to notes and projects |

### Career and learning

| Table | Purpose |
| --- | --- |
| `roadmaps` | A learning path |
| `roadmap_modules` | Ordered sections of a roadmap |
| `roadmap_topics` | Topics inside a module |
| `roadmap_resources` | Links and references for a topic |
| `skills` | Skill catalogue with proficiency |
| `skill_evidence` | Evidence backing a skill rating |
| `dsa_problems` | DSA problem bank |
| `dsa_attempts` | Individual attempts with outcome and notes |
| `applications` | Job applications |
| `application_events` | Timeline events for an application |
| `interviews` | Scheduled interview rounds |
| `interview_feedback` | Post-interview assessment |

### Business

| Table | Purpose |
| --- | --- |
| `clients` | Freelance clients |
| `leads` | Prospective clients |
| `proposals` | Quotes sent to clients |
| `invoices` | Invoices raised against clients |
| `payments` | Payments received against invoices |
| `expenses` | Business expenses |

### Portfolio

| Table | Purpose |
| --- | --- |
| `portfolio_profile` | Single-row public profile |
| `portfolio_projects` | Portfolio case studies |
| `experiences` | Employment and education history |
| `certifications` | Certifications earned |
| `achievements` | Awards and milestones |

### AI and automation

| Table | Purpose |
| --- | --- |
| `conversations` | AI conversation threads |
| `chat_messages` | Messages inside a conversation |
| `ai_provider_settings` | Non-secret provider configuration and key presence flag |
| `ai_action_proposals` | Proposed AI actions awaiting human approval |
| `automations` | Rule definitions |
| `automation_logs` | Execution history for automations |

## Migration policy

1. Migrations are plain SQL files in `src-tauri/migrations/`, named `NNNN_description.sql`.
2. `build.rs` embeds them into the binary; the runner applies them in filename order at launch.
3. Applied migrations are recorded in `__dm_migrations` and never re-run.
4. Each migration must be forward-only and safe to apply to an existing database.
5. Schema changes require a matching update to `src/lib/db/schema.ts` in the same change.

## Backup and restore

- **Backup** uses SQLite's `VACUUM INTO`, producing a consistent single-file snapshot.
- **Restore** validates the source file, checkpoints the write-ahead log, replaces the database file and reopens the connection.
- Backups are written to a user-selected location and are never overwritten silently.
