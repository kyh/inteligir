# 0044. A server of our own keeps an Obsidian vault for Claude

Status: Accepted, 2026-12-28

## Context

Notes kept in Obsidian live on the person's devices and on Obsidian's servers, encrypted. Claude on
the web or a phone can reach neither. Obsidian publishes a sync client that runs without the app,
`obsidian-headless`, so a server can hold a synced copy. Servers that do this exist, but each is one
person's project, and whatever holds the copy can read and delete the whole vault.

The client is in beta. People report files deleted by mistake and connections that hang without an
error. Its licence doesn't let anyone pass it on. It needs a process and a disk, which a function
doesn't have.

## Decision

- The vault is part of the site: its page, sign-in, connector and tables are the site's own. Only
  what must sit beside the files is apart: `@repo/vault-engine`, one bundled file that runs
  Obsidian's client and answers `@repo/service` alone, over the contract, with a token per account.
- On Vercel each account's engine runs in a Sandbox of its own with its files on a Drive. A Drive
  outlives the sandbox, where a Cloudflare container starts from an empty disk each time. The first
  call starts the engine, it rests after four minutes without one, and a daily cron wakes it to
  record and back up what changed in Obsidian. Off Vercel it is a process beside the server.
- The machine can stop at any moment, so a mark is on the disk from before the client starts until
  it has stopped and all is written. An engine that finds the mark drops its copy and the client's
  memory of it, and downloads the vault again. A copy that is empty, stale or cut short is never
  synced, since the client would send the gaps as deletions.
- Obsidian's own client does the syncing, installed on the Drive from npm at the versions and hashes
  a lockfile pins. Nothing here speaks its protocol.
- A vault starts read-only. The owner turns two-way sync on, and changes are taken only while the
  copy is level with Obsidian.
- An edit names the version of the note it read and the exact text it replaces. A note that changed
  since is refused, so Claude reads it again rather than writing over it.
- Every change, from here or from Obsidian, is a commit in a git repository beside the vault, pushed
  to a private GitHub repository when one is set. Undo is a restore from it.
- Before each start, files the client believes are synced but which are missing on disk are put back
  from the history. If the history lacks one, syncing pauses. More than 20 deletions from Obsidian in
  an hour pause it too, and a client that goes quiet for ten minutes is restarted. Only the person
  ends a pause.
- `/vault/mcp` is a second connector with scopes of its own (`vault:read`, `vault`), allowed apart
  from the workspace's: a token for one opens nothing of the other. Its tools are the vault's alone,
  and the built-in agent and the command line don't have them.
- Apps that save pages use keys that can do nothing else.
- `VAULT_ENABLED` turns all of it on. Off, the site has no vault page, route or query.

## Consequences

- Vercel can read the vault, though Obsidian's sync is encrypted end to end, and Obsidian's sign-in
  token is on the Drive. The privacy policy has to say so before anyone but the owner uses it.
- The first call after a rest waits for the machine and for the copy to be level, a few seconds.
- A change in the client's output or its files can break the guards, so a new version of it is read
  and tried before the pin moves.
- Two edits to the same words, here and on a device within one sync, are merged by the client, and
  one of them can be lost from the note. The history holds the version from here.
- The history grows with attachments. Files over 95 MB, GitHub's limit, sync but have no undo.
- An account has one vault.
