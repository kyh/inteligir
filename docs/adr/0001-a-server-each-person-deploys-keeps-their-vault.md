# 0001. A server each person deploys keeps their Obsidian vault

Status: Accepted, 2026-12-28

## Context

Notes kept in Obsidian live on the person's devices and, encrypted, on Obsidian's servers. An agent
in the cloud reaches neither. Obsidian publishes a sync client that runs without the app,
`obsidian-headless`, so a server can hold a synced copy. Whatever holds that copy can read and delete
the whole vault.

The client is in beta. People report files deleted by mistake and connections that hang without an
error. Its licence doesn't let anyone pass it on. It needs a process and a disk, which a function
doesn't have.

Until this decision Inteligir was a workspace of its own: an editor, views, a Mac and an iPhone app.
Obsidian covers that, so what remains is what Obsidian lacks.

## Decision

- Each person deploys the server to their own Vercel account. It has one owner and one vault, and
  nobody else's server holds their notes.
- One setting, `OWNER_PASSWORD`, signs the owner in. The database comes with the deployment, the
  other secrets are made in it, and a production build applies the migrations. Our tables sit in a
  Postgres schema of their own, `inteligir`, so they can share a database.
- What must sit beside the files is apart: `@repo/vault-engine`, one bundled file that runs
  Obsidian's client in a Vercel Sandbox with the vault on a Drive, and answers only the site. A Drive
  outlives the sandbox, where a Cloudflare container starts from an empty disk each time.
- Obsidian's own client does the syncing, installed on the Drive from npm at the versions and hashes
  a lockfile pins. Nothing here speaks its protocol.
- The machine can stop at any moment, so a mark is on the disk from before the client starts until it
  has stopped and all is written. An engine that finds the mark drops its copy and the client's
  memory of it, and downloads the vault again. So does one whose copy lacks a file nobody deleted
  here. The client would send those gaps as deletions.
- A vault starts read-only. The owner turns two-way sync on, and changes are taken only while the
  copy is level with Obsidian. More than 20 deletions from Obsidian in an hour pause the sync, and
  only the owner ends a pause.
- An edit names the version of the note it read and the exact text it replaces. A note that changed
  since is refused.
- Undo is Obsidian's version history. A second history here would cost more code than the server.
- Agents connect over MCP: OAuth where they can open a sign-in page, a key where they can't. Pages
  are saved with keys that do nothing else.

## Consequences

- Vercel can read the vault, though Obsidian's sync is encrypted end to end, and Obsidian's sign-in
  token is on the Drive.
- Past Obsidian's own limit, a month on Sync Standard, a bad edit can't be undone.
- The first call after a rest waits for the machine and for the copy to be level.
- A change in the client's output or its files can break the guards, so a new version of it is read
  and tried before the pin moves.
- Two edits to the same words, here and on a device within one sync, are merged by the client, and
  one of them can be lost from the note.
- A deployment is a copy of the repository, so its owner updates it by hand.
