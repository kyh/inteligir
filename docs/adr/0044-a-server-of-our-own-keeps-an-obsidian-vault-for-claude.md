# 0044. A server of our own keeps an Obsidian vault for Claude

Status: Accepted, 2026-12-28

## Context

Notes kept in Obsidian live on the person's devices and on Obsidian's servers, encrypted. Claude on
the web or a phone can reach neither. Obsidian publishes a sync client that runs without the app,
`obsidian-headless`, so a server can hold a synced copy. Servers that do this exist, but each is one
person's project, and whatever holds the copy can read and delete the whole vault.

The client is in beta. People report files deleted by mistake and connections that hang without an
error. Its licence doesn't let anyone pass it on.

## Decision

- `apps/vault` is one container with a disk, for one person and one vault. It shares no code or data
  with the workspace, and is deployed on its own. A process that stays up and a disk that lasts are
  what the client needs and Vercel's functions don't have.
- Obsidian's own client does the syncing, pinned to one version, as a child process. Nothing here
  speaks its protocol.
- The server starts read-only. The owner turns two-way sync on, and changes are taken only while the
  copy is level with Obsidian.
- An edit names the version of the note it read and the exact text it replaces. A note that changed
  since is refused, so Claude reads it again rather than writing over it.
- Every change, from here or from Obsidian, is a commit in a git repository beside the vault, pushed
  to a private GitHub repository when one is set. Undo is a restore from it.
- Before each start, files the client believes are synced but which are missing on disk are put back
  from the history. If the history lacks one, syncing pauses. More than 20 deletions from Obsidian in
  an hour pause it too, and a client that goes quiet for ten minutes is restarted.
- The owner signs in with a passkey. Assistants connect over OAuth, to read or to read and change.
  Apps that save pages use keys that can do nothing else.

## Consequences

- The host can read the vault, though Obsidian's sync is encrypted end to end.
- A change in the client's output or its files can break the guards, so a new version of it is read
  and tried before the pin moves. The image is never published.
- Two edits to the same words, here and on a device within one sync, are merged by the client, and
  one of them can be lost from the note. The history holds the version from here.
- The history grows with attachments. Files over 95 MB, GitHub's limit, sync but have no undo.
- A second vault is a second server.
