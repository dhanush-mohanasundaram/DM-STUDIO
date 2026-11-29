# Development

## Prerequisites

The browser frontend includes the workspace shell, task management, inbox capture and module scaffolds. Task and capture data use browser local storage. Tauri, Rust, SQLite and installer commands remain planned and are not functional until those project layers are added.

| Tool | Minimum | Notes |
| --- | --- | --- |
| Node.js | 20 LTS | `node --version` |
| npm | 10 | ships with Node 20 |
| Rust | 1.77+ (stable) | `rustup` |
| Visual Studio Build Tools | 2022, "Desktop development with C++" | required by `rusqlite`'s bundled SQLite and by Tauri on Windows |
| Windows 10/11 | Build 1809+ | WebView2 runtime is preinstalled on Windows 11 and current Windows 10 |

Check the toolchain:

```bash
node --version
npm --version
rustc --version
cargo --version
```

## Install

```bash
npm install
npm run dev
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server on `http://localhost:1420` |
| `npm run build` | Type-check (`tsc -b`) then build the frontend into `dist/` |
| `npm run preview` | Serve the production frontend build |
| `npm run typecheck` | TypeScript only, no emit |
| `npm run lint` | ESLint over `src` |
| `npm run test` | Vitest run mode |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:ui` | Vitest browser UI |
| `npm run tauri` | Tauri CLI passthrough (native project not implemented) |
| `npm run tauri:dev` | Planned desktop workflow; unavailable until `src-tauri` is implemented |
| `npm run tauri:build` | Planned installer workflow; unavailable until `src-tauri` is implemented |
| `npm run db:generate` | Planned database workflow; schema/migrations are not implemented |
| `npm run db:check` | Planned database workflow; schema is not implemented |

## Database workflow

Runtime migrations live in `src-tauri/migrations/` and are applied automatically when the app starts. To add a schema change:

1. Create `src-tauri/migrations/NNNN_short_description.sql`.
2. Apply the same change to `src/lib/db/schema.ts`.
3. Restart the app — the runner applies the new file and records it in `__dm_migrations`.

`npm run db:generate` is available for schema diffing, but the SQL files in `src-tauri/migrations/` are the source of truth for what the binary applies.

## Icons

The Tauri bundler needs a platform icon set. Generate it from the SVG source:

```bash
npm run tauri icon ./src-tauri/icons/app-icon.svg
```

This writes `32x32.png`, `128x128.png`, `128x128@2x.png`, `icon.icns` and `icon.ico` into `src-tauri/icons/`.

## Environment variables

Copy `.env.example` to `.env` for local development:

```
VITE_NVIDIA_NIM_BASE_URL=https://integrate.api.nvidia.com/v1
VITE_NVIDIA_NIM_MODEL=meta/llama-3.3-70b-instruct
```

The NVIDIA NIM API key is **not** read from the frontend environment. It is entered in Settings and stored by the Rust side in the operating system credential store. `.env` is git-ignored.

## Code conventions

- **TypeScript:** strict mode, no `any` in application code, path alias `@/` → `src/`.
- **Components:** functional components, typed props, no default exports except route pages.
- **Forms:** React Hook Form + Zod resolver. Validation messages are user-facing strings.
- **Data:** all reads and writes go through `src/lib/db`; components never call `invoke` directly except for AI and OS-level commands.
- **Rust:** `thiserror` for error types, `serde` for IPC payloads, no `unwrap()` outside tests.
- **Comments:** only where the intent is not obvious from the code.

## Testing

```bash
npm run test
```

Tests live beside the code they cover as `*.test.ts` / `*.test.tsx` and are picked up by `src/test/setup.ts`, which installs `@testing-library/jest-dom` matchers and stubs `window.matchMedia`.

## Troubleshooting

**`npm run tauri:dev` fails with "failed to run custom build command"**
The Rust toolchain or MSVC build tools are missing. Install Visual Studio Build Tools 2022 with the "Desktop development with C++" workload, then reopen the terminal.

**`error: linker 'link.exe' not found`**
Same cause as above — the MSVC environment is not initialised in the current shell.

**The window opens blank**
Confirm `npm run dev` serves on port `1420` and that `tauri.conf.json` `devUrl` matches. Check the browser console in the devtools shortcut (`Ctrl+Shift+I` in development builds).

**"Database is locked"**
The database is opened with WAL mode and a 5-second busy timeout. If the error persists, another DM Studio instance is holding the file — close it fully from the system tray.

**AI features report "not configured"**
Open Settings → AI, enter the NVIDIA NIM API key, and use **Test connection**. The key is stored in the OS credential store, not in the database.

**Port 1420 already in use**
`vite.config.ts` uses `strictPort`. Free the port or change `server.port` and the matching `devUrl` in `src-tauri/tauri.conf.json`.
