# Building the desktop app

How to build, install and update Journal Stack for Windows and macOS. What the app does is in the
[main README](../README.md). Run the commands from the top of the repo unless a step says otherwise.

## Build on Windows

Prerequisites (one-time):

- Rust with the MSVC toolchain:
  `rustup default stable-x86_64-pc-windows-msvc`
- Visual Studio C++ Build Tools ("Desktop development with C++" workload)
- Node.js 22.13 or later (the same binary is bundled into the app, and the
  first-run scripts need the built-in `node:sqlite` module)

From the repo root, produce the standalone server and copy it into the
desktop resources:

```powershell
npm install
npm run build

# Copy the standalone payload Tauri bundles (server.js + static + public).
# Wipe the assembled payload first — Copy-Item -Recurse nests a folder inside
# an existing same-named target, which silently breaks static asset serving.
Remove-Item -Recurse -Force desktop\resources\app -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force `
  desktop\resources\app\scripts, desktop\resources\app\public | Out-Null
Copy-Item -Recurse -Force .next\standalone\* desktop\resources\app\
Copy-Item -Recurse -Force .next\static       desktop\resources\app\.next\static
# public\ is optional (the repo ships without one).
if (Test-Path public) {
  Copy-Item -Recurse -Force public\* desktop\resources\app\public\
}

# Copy migrations, seed data, first-run scripts, and a Node binary for the sidecar
New-Item -ItemType Directory -Force desktop\resources\migrations, `
  desktop\resources\seed, desktop\resources\app\scripts | Out-Null
Copy-Item -Recurse -Force prisma\migrations\*        desktop\resources\migrations\
Copy-Item -Force data\journals.example.json          desktop\resources\seed\
Copy-Item -Force scripts\apply-migration.mjs         desktop\resources\app\scripts\
Copy-Item -Force desktop\scripts\seed.mjs            desktop\resources\app\scripts\
Copy-Item -Force (Get-Command node).Source `
  desktop\src-tauri\binaries\node-x86_64-pc-windows-msvc.exe
```

Then build the app:

```powershell
cd desktop
npm install
npm run tauri build
```

Installers are written to
`desktop/src-tauri/target/release/bundle/` (`.msi` and NSIS `.exe`).

## Build on macOS

Prerequisites (one-time):

- Xcode or the Xcode Command Line Tools (`xcode-select --install`)
- Rust, installed with [rustup](https://rustup.rs)
- Node.js 22.13 or later. Use the same Node for every step below: it is the
  binary that gets bundled, and `better-sqlite3` is compiled against it.

From the repo root:

```bash
npm install
npm run build

# Assemble the server payload, migrations, seed data and Node binary
# under desktop/ (replaces the PowerShell copy steps above).
node desktop/scripts/prepare-resources.mjs

cd desktop
npm install
npm run tauri build -- --bundles app
```

The app is written to
`desktop/src-tauri/target/release/bundle/macos/Journal Stack.app`.

`-- --bundles app` skips the `.dmg` disk image, which is only useful for
handing the app to someone else.

## Install on Windows

1. Build the installers by following [Build on Windows](#build-on-windows).
2. Open `desktop\src-tauri\target\release\bundle\` and run either the `.msi`
   in `msi\` or the setup `.exe` in `nsis\`. They install the same app; you
   only need one.
3. Start **Journal Stack** from the Start menu.

Good to know:

- The app displays its pages with Microsoft's WebView2 component. Windows 11
  includes it; on Windows 10 the installer downloads it if it is missing.
- The installer is not code-signed. On the PC that built it this makes no
  difference, but if you copy it to another PC, Windows may warn that it comes
  from an unknown publisher. Choose **More info ▸ Run anyway**.
- To remove the app, use **Settings ▸ Apps ▸ Installed apps**.

## Install on macOS

1. Build the app by following [Build on macOS](#build-on-macos).
2. Open `desktop/src-tauri/target/release/bundle/macos/` and drag
   `Journal Stack.app` into your Applications folder. (It also runs from where
   it was built if you just double-click it.)
3. Open **Journal Stack** from Launchpad, Spotlight or the Applications folder.

Good to know:

- The app is not signed with an Apple Developer ID. It opens normally on the
  Mac that built it, but macOS will block a copy sent to a different Mac, so
  build it on each Mac you want to use it on.
- The first launch after building or updating can take a minute or so to show
  the feed. Later launches are immediate.
- To remove the app, drag it from Applications to the Trash.

## Updating

Get the newer code, build again, and install over the old copy:

- **Windows:** run the new installer. If it reports that the app is already
  installed, uninstall the old one first; if the uninstaller offers to delete
  application data, leave that unticked.
- **macOS:** drag the new `Journal Stack.app` into Applications and choose
  Replace.

Your journals, saved articles and institution carry over, because they live
in the data folder rather than in the app. The app updates its database by
itself the next time it starts.

## Where your data lives

Everything the desktop app stores is in one folder, separate from the
`prisma/dev.db` used when running from source:

- Windows: `%APPDATA%\com.journalstack.app\`
- macOS: `~/Library/Application Support/com.journalstack.app/`

| File | What it is |
| --- | --- |
| `dev.db` | Your journals, articles, saved list and institution. Copy this file to back up or move your data. |
| `settings.json` | macOS only: the colour theme you chose. |
| `startup.log` | What happened during the most recent launches. Look here first if the app will not start. |

Removing the app leaves this folder in place. To start again from scratch,
quit the app and delete the folder; the next launch sets up a fresh one.

## How it works

- The desktop build keeps the full Next.js app intact and runs it as a bundled
  Node process on a private loopback port, chosen fresh at each launch. Nothing
  is exposed on the network. Source for the shell lives in
  [this folder](.).
- On every launch the app applies any new database migrations before showing
  the window.
- The build artifacts under `desktop/` (`node_modules`, `resources`,
  `src-tauri/target`, `src-tauri/binaries`) are gitignored and regenerated by
  the build steps above.
