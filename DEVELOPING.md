# Running and changing Journal Stack

Notes for anyone working with the code of the web and desktop versions. What the app does is in the
[README](./README.md).

## Run it locally

Requires Node.js 22.13 or later (the migration script uses the built-in
`node:sqlite` module).

```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

Then open `http://localhost:3000/feed`.

After pulling a newer version, run `npm run db:migrate` again: it applies any
new migrations and leaves your data alone. (The desktop app does this by itself
on every launch.)

## Desktop app

Journal Stack also runs as an ordinary desktop app on Windows and macOS: it
opens in its own window, with no terminal, no server to start and no browser
tab. Both versions are built from this one codebase with
[Tauri](https://tauri.app) and have every feature of the web version.

There is no ready-made download yet. [desktop/BUILDING.md](./desktop/BUILDING.md)
has the steps to build, install and update it.

### What the desktop app does

- **Sets itself up.** The first launch creates your database and follows a
  starter set of journals, so the feed is ready to refresh straight away.
- **Keeps your data on your computer**, in a folder separate from the app
  (see [Where your data lives](./desktop/BUILDING.md#where-your-data-lives)). Updating or
  reinstalling the app does not touch it.
- **Opens articles in your normal browser.** `Open journal link` and
  `Open via Institution` hand the page to your default browser, where your
  library sign-in and saved passwords already work. The app window itself
  only ever shows Journal Stack.
- **Runs one copy at a time.** Launching it again brings the open window to
  the front.
- **Works offline for reading what you already have.** It needs the internet
  to refresh journals, look up journal details and open articles.

The two versions differ in a few places:

| | Windows | macOS |
| --- | --- | --- |
| What you install | An installer (`.msi` or setup `.exe`) | `Journal Stack.app`, dragged into Applications |
| Settings (institution, appearance, guides) | Gear button in the header | **Journal Stack ▸ Settings** in the menu bar |
| Runs on | 64-bit Windows 10 or 11 | The kind of Mac it was built on (Apple Silicon or Intel) |
| Data folder | `%APPDATA%\com.journalstack.app` | `~/Library/Application Support/com.journalstack.app` |

## Adding a library

To add a library to the built-in list, add its name and resolver address to
`data/institutions.json`. The addresses there come from
[Zotero's OpenURL resolver directory](https://www.zotero.org/openurl_resolvers),
which lists several hundred more. Each built-in address answered a test lookup
when it was added; that shows the address is live, not that it reaches full
text for every article.

## Adding a theme

To add a theme, give it an entry in `lib/themes.ts`, a matching
`:root[data-theme="…"]` block in `app/globals.css`, and a row in `THEMES` in
`desktop/src-tauri/src/lib.rs` (a test fails if the last one is missing).
