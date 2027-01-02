# Journal Stack

Journal Stack is a local-first app for keeping up with the journals you care about and getting to full text with less friction.

It is built for a simple workflow: follow journals, scan new articles, save what matters, and open either the publisher page or your institution-routed access link from one place.

**On iPhone:** [Get Journal Stack on the App Store](https://apps.apple.com/us/app/journal-stack/id6853373823)
(one purchase, no subscription) ·
[About the app](https://tawhetsell.github.io/Journal-Stack/) ·
[Support](https://tawhetsell.github.io/Journal-Stack/support.html) ·
[Privacy](https://tawhetsell.github.io/Journal-Stack/privacy.html)

The rest of this page is about the web and desktop versions, whose code is in this repo.

## Screenshots

| Articles | Journals |
| --- | --- |
| ![Journal Stack articles](./Screenshot1.png) | ![Journal Stack journals view](./Screenshot2.png) |

## What You Can Do

- Follow journals and keep a personal list of sources you care about
- Find a journal by its title and add it in two clicks
- Or add journals by RSS feed URL or Crossref ISSN, with one-click metadata lookup
  that auto-fills the publisher, homepage, and ISSNs
- Edit or delete journals at any time
- Refresh followed journals to pull in newly available articles
- Browse new articles in one list (`Articles`) or grouped by journal (`Journals`)
- Search everything your journals have published, however old, by topic, title or author
- Sort by `Recent` or `Unread`; articles you have read are greyed
- Open article details with title, authors, abstract, DOI, and journal metadata
- Choose between `Open journal link` and `Open via Institution`
- Set your own institution: pick your library from a short list or paste its
  link-resolver address (see [Your institution](#your-institution))
- Pick a colour theme, with a light/dark button in the header
  (see [Appearance](#appearance))
- Save articles into a lightweight reading queue
- Run it as a native desktop app (see [Desktop App](#desktop-app)) or in the browser
- Work in a clean, local-first interface without depending on a hosted service

## Main Views

### Articles

Articles is the main reading surface. It is designed for quickly scanning what is new across the journals you follow.

You can:

- see one list from all your journals (`Articles`, the default) or group articles by journal (`Journals`)
- sort by recency (`Recent`) or put the ones you have not read first (`Unread`). An article counts as read once you open its page or one of its links
- save an article from the button at its top right
- jump directly from discovery to the article page or access link

### Journals

The journals page is where you manage your source list.

You can:

- type a journal's title and pick it from the list, which fills in the rest
- or add a journal by title plus either an RSS feed URL or a Crossref ISSN
- use `Look up journal details` to auto-fill publisher, homepage, and ISSNs
- edit or delete an existing journal, follow or unfollow it, or refresh its source on demand, all from its `More` button

### Search

Search finds older articles in the journals you follow, through Crossref. Type a topic, a title or an author, and narrow it to one journal if you like. Results you save go to Saved; the others are not added to Articles and are cleared after a day. A journal needs an ISSN to be searched.

### Saved

The saved view acts as a lightweight reading queue for articles you want to return to later. Sort it by `Recently Saved` or `Unread First`.

### Guides

Settings lists short guides (getting started, adding journals, reading and sorting, saving, opening full text) and the About, Privacy and Acknowledgements pages.

### Settings

Your institution, appearance and the guides live under Settings:

- **macOS app:** **Journal Stack ▸ Settings** in the menu bar.
- **Browser and Windows app:** the gear button in the header.

## Why Use It

Journal Stack is useful if your current workflow looks something like:

- checking several journal sites separately
- clicking through multiple publisher pages
- bouncing through a library resolver to reach full text

Instead, this app gives you one place to monitor journals and two clear next actions on each article:

- go straight to the publisher page
- go through the institution-aware route

## Your institution

`Open via Institution` sends an article's details to your library's link
resolver, which signs you in and finds the full text. The first time you click
it, Journal Stack asks which library to use:

- **Pick from the list.** A short built-in list of university libraries
  (`data/institutions.json`).
- **My library isn't listed.** Paste your library's link-resolver address. To
  find it, search your library's website for "link resolver" or "OpenURL", or
  ask a librarian. Journal Stack appends the article's details to whatever you
  paste, in the standard OpenURL format.
- **I don't have an institution.** Hides the button.

Change it later under Settings: the gear button in the header, or
**Journal Stack ▸ Settings ▸ Institution…** in the macOS app's menu bar.

To add a library to the built-in list, add its name and resolver address to
`data/institutions.json`. The addresses there come from
[Zotero's OpenURL resolver directory](https://www.zotero.org/openurl_resolvers),
which lists several hundred more. Each built-in address answered a test lookup
when it was added; that shows the address is live, not that it reaches full
text for every article.

## Appearance

There are six colour themes in three families, each with a light and a dark
version:

| Family | Light | Dark |
| --- | --- | --- |
| Journal Stack | Journal Stack Light | Journal Stack Dark |
| [Flexoki](https://stephango.com/flexoki) | Flexoki Light | Flexoki Dark |
| [Modus](https://protesilaos.com/emacs/modus-themes) | Modus Operandi Tinted | Modus Vivendi Tinted |

- The sun/moon button in the header switches between the light and dark
  version of the family you are using.
- To change family, choose a theme under Settings ▸ Appearance.

A fresh install starts in Modus Operandi Tinted, so its dark mode is Modus
Vivendi Tinted. Your choice is remembered between launches.

To add a theme, give it an entry in `lib/themes.ts`, a matching
`:root[data-theme="…"]` block in `app/globals.css`, and a row in `THEMES` in
`desktop/src-tauri/src/lib.rs` (a test fails if the last one is missing).

## Run It Locally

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

## Desktop App

Journal Stack also runs as an ordinary desktop app on Windows and macOS: it
opens in its own window, with no terminal, no server to start and no browser
tab. Both versions are built from this one codebase with
[Tauri](https://tauri.app) and have every feature listed above.

There is no ready-made download yet; that is one of the
[next steps](#next-steps). Until then, [desktop/BUILDING.md](./desktop/BUILDING.md)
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

## Next Steps

Planned, in this order:

1. **Check the Windows build.** Rebuild and run the Windows app with the
   latest changes (colour themes, institution setting), which so far have only
   been built on macOS.
2. **Download links.** Publish ready-made installers on a GitHub Releases
   page, built automatically whenever a version is tagged, so nobody has to
   build the app to use it. The Windows installer will be unsigned at first,
   which means one "unknown publisher" warning on install.
3. **A signed Mac app.** The Apple Developer account used for the iPhone app
   also lets the Mac app be signed so a downloaded copy opens
   without warnings. Until then, any Mac download is unsigned and macOS asks
   for approval before opening it.

## Notes

- Journal Stack is a server-rendered app, not a static site.
- Data is stored locally: in `prisma/dev.db` when run from source, and in your
  app-data folder for the desktop app (see [Where your data lives](./desktop/BUILDING.md#where-your-data-lives)).
- GitHub is useful for syncing the code between machines, but not for hosting the full app on GitHub Pages in its current form.

## Acknowledgements

- Built through natural language prompting using `claude-fable-5.2` in Claude Code
