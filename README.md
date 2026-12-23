# Inteligir

> Notes, plans and saved pages, in one personal workspace.

Inteligir keeps what you write and what you save in one place, laid out like
the folders and files on your computer. A file is a note, a saved page, a PDF, a
picture, a recording or a video, and a folder holds files and other folders.
Your Mac, your iPhone and a browser tab all show the same workspace.

- **Write**: notes in blocks (to-dos, toggles, tables, callouts, columns,
  tabs, charts, formulas, diagrams), with markdown underneath, linked to each
  other and to what you saved.
- **Save**: links, articles, videos, images, PDFs and files, from the browser
  extension, your iPhone's share sheet, or by pasting or dropping onto the
  window. A saved page keeps its readable article.
- **Organize**: give files properties such as a status, a date or a price, and
  see a folder as a table, board, list, gallery, calendar, timeline or chart. A
  smart folder gathers files from the whole workspace by rules you set.
- **Ask**: the built-in agent searches, files, summarizes and edits with you,
  and you can undo every change it makes. Your own Claude or ChatGPT can reach
  the same workspace through the connector, once you connect it.
- **Automate**: a rule acts when a property changes, a property can fill itself
  from what a file says, and a routine has the agent work on a schedule.
- **Take it out**: export the whole workspace as markdown files in their
  folders, or publish one file or folder as a read-only web page.

## Get it

**[Download for Mac (Apple silicon)](https://www.inteligir.com)**

What you need:

- An account, which needs an invite while it's early; its first 1 GB is free.
- A Mac with Apple silicon, or a browser for your workspace at
  inteligir.com/workspace.
- To save from your browser, Chrome, Arc, Brave or Edge with the Inteligir
  extension, which saves as whoever is signed in to inteligir.com in that
  browser.
- Nothing else to install, and no plan of your own for the built-in agent.

Your workspace lives in your account, and the Mac app shows it from
inteligir.com. With no connection you can still write in an open note, make
notes, and move, rename or delete files: each change waits on the device and
goes once you're back. Searching, adding files and asking the agent need a
connection. The iPhone also keeps what you last opened. The iPhone app comes by
TestFlight invite.

Bringing notes or bookmarks with you? Settings › Import takes a zip of notes, a
single Markdown, CSV or web page file, or a Raindrop CSV backup.

What each device sends, and where: [docs/privacy.md](./docs/privacy.md).

## For developers

One Next.js app on Vercel ([`apps/web`](./apps/web/README.md)) serves the
site, the accounts, the cloud and the built-in agent, each account's workspace
its rows in Postgres on Supabase and its files in Vercel Blob; the Mac app's
window, the browser tab, the iPhone app and the browser extension read and
write it online over one `/v1` wire. The signed Mac build is on the
latest GitHub release, the iPhone app ships to TestFlight and the extension to
the Chrome Web Store ([`docs/releasing.md`](./docs/releasing.md)).

- [`AGENTS.md`](./AGENTS.md): what the app is, the quickstart, the map
  of the code and the rules; each folder's README is its own map.
- [`docs/development.md`](./docs/development.md): every command, port and
  gate.
- [`CONTEXT.md`](./CONTEXT.md): what the words mean.

## License

Licensed under the [MIT license](./LICENSE).
