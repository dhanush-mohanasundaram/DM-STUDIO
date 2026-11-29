# DM STUDIO desktop development

DM STUDIO uses Tauri 2 around the existing React 18 and Vite frontend. The web UI and browser-local task/capture storage remain unchanged; SQLite migration and cloud sync are not part of this desktop setup. Public portfolio links open in the system browser through Tauri's opener plugin.

## Requirements

- Windows 10 version 1803 or later (Windows 11 recommended).
- Node.js LTS and npm. The current machine reports Node 27 alpha with npm 11.16; npm warns that this Node prerelease is outside its supported range.
- Rust stable for `x86_64-pc-windows-msvc`.
- Visual Studio Build Tools with **Desktop development with C++**, including the MSVC x64 tools and Windows SDK.
- Microsoft Edge WebView2 Runtime.

On the inspected machine, WebView2 Runtime 158.0.4370.45 is present. Rustup files were placed under `E:\DMStudioToolchains\Rust`, but the Tauri CLI currently cannot detect `rustc` or Cargo in the VS Code task environment. Restart VS Code after confirming that directory's `bin` folder is on `PATH`, then verify with `npm run tauri -- info`. The CLI also reports no Visual Studio Build Tools instance with MSVC and Windows SDK; complete the **Desktop development with C++** workload manually. C: had 7.55 GiB free at the earlier inspection; recheck before installing, use E: for install/cache locations where possible, and do not continue if the installer's C: requirement exceeds current free space.

For official prerequisites, see the [Tauri Windows setup](https://v2.tauri.app/start/prerequisites/) and [Microsoft Build Tools installation-location guidance](https://learn.microsoft.com/en-us/visualstudio/install/change-installation-locations?view=vs-2022).

## Run the desktop app

From the project directory:

```powershell
npm install
npm run tauri:dev
```

Tauri starts Vite on `http://127.0.0.1:1420` and opens the native DM STUDIO window. The window is resizable and uses the existing app UI and logo. Restart VS Code after installing Rust if its terminal does not see the updated user `PATH`.

The Windows app icons in `src-tauri/icons/` are generated from the existing `src/assets/dm-monogram.png` logo. Regenerate them after changing the logo with:

```powershell
npm run tauri -- icon src/assets/dm-monogram.png --output src-tauri/icons
```

## Build the Windows installer

```powershell
npm run tauri:build
```

The configured output is an NSIS x64 installer under:

```text
src-tauri/target/release/bundle/nsis/
```

The expected installer name is `DM STUDIO_0.1.0_x64-setup.exe`; verify the actual filename after a successful build. The installer will be unsigned because code-signing certificates are not configured.

Install by opening the generated `.exe` and following its prompts. Uninstall from Windows **Settings → Apps → Installed apps**. WebView2 is bundled using Tauri's default bootstrapper behavior if the target machine does not already have the runtime.

## Rebuild after changes

1. Make frontend or Rust changes in the existing project.
2. Run `npm test` and `npm run build` for frontend validation.
3. Run `npm run tauri:dev` to test the native window.
4. Run `npm run tauri:build` to recreate the installer.

Build artifacts, including the installer, are under `src-tauri/target/`; Rust toolchains and Cargo caches use the configured E: paths on the inspected machine.

## Known limitations and troubleshooting

- Task and capture data are persisted in SQLite inside the desktop app. Existing browser-local task/capture records are migrated on first desktop launch. Broader module schemas, backup/export, and cloud sync are not implemented yet.
- Provider-connected AI is not implemented. No credentials are embedded in the frontend.
- If `cargo` is not found after Rust installation, restart VS Code so terminals inherit the updated user environment; confirm `RUSTUP_HOME` and `CARGO_HOME` point to the E: toolchain directories.
- If native compilation reports a missing linker or Windows SDK, complete the **Desktop development with C++** workload in Visual Studio Installer, then rerun the build.
- The inspected Node.js is a prerelease outside npm's supported range. Use a supported Node.js LTS if Tauri/npm reports runtime compatibility errors.
