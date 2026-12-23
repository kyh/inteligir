# 0013. Offline uses libraries, not our own sync

Status: Accepted, 2026-12-19, on the web, Mac and iPhone.

## Context

Offline editing had its own save queue and block-by-block merge, about 1,200 lines across editor,
client and phone, with a conflict prompt and an "agent is editing" pause.

## Decision

- **A note's body is a Yjs document.** The root is `XmlText` named `content`; each top-level
  element is one block and keeps its `section` attribute.
- **The editor binds with `@slate-yjs/core`, not `@platejs/yjs`.** Plate's package imports its
  network providers (Hocuspocus, WebRTC) up front, and we sync over our own HTTP API. Our plugin
  (`packages/editor/src/file/shared-body.ts`) binds the document beneath every other Plate plugin,
  so the document takes operations as Plate rewrote them (a split block's new id), and puts the
  document's own undo back on top of Plate's history, so undo never takes back another device's
  typing.
- **The device keeps the document in IndexedDB** with `y-indexeddb`, one database per note
  (`note:<id>`), and opens on it before the server answers.
- **One RPC syncs a body:** `files.syncBody({ id, update, vector })` sends what the server lacks and
  answers what the device lacks. The server keeps the document in `file_body.doc`, seeded from the
  blocks the first time a device syncs. Blocks stay the projection every server reader uses
  (search, the agent, export).
- **Writes from elsewhere** (the agent, Undo, a fill) still write blocks; the server lays them onto
  the stored document as a change, so a device merges them like any other edit.
- **A refused update is not merged** (a note too long, a block too large, a missing attachment, a
  file in Deleted). The device keeps it and says why; it resends once the cause clears.
- **Every other write is a TanStack Query mutation that pauses offline**, kept by TanStack's
  persister (`localStorage` in the tab, the app's storage on the iPhone) (only paused mutations, never reads) and resumed on the next launch
  through the function registered for its key (`@repo/client/offline-writes`). Writes run one at
  a time in the workspace's queue, so a property set on a new note waits for the note.
- **A new note opens offline.** Its id is minted on the device, its row is shown before the
  workspace has it, and its body starts with one empty block that the server adopts instead of
  seeding its own.
- The extension and share sheet keep their small save queues.

## Consequences

- The block merge, its conflict prompt, the unsent banner and the agent pause are gone.
- Typing that never reached the server stays in IndexedDB until that note is opened again: nothing
  flushes it in the background.
- A kept write resumes without its screen's optimistic overlay: the screen shows it once it lands.
- Adding a file or photo (its bytes) and reading a page again still need a connection.
- Signing out clears the documents a device keeps. The page deletes its own `note:` databases; on
  the iPhone a small native module (`apps/mobile/modules/web-databases`) removes the web views'
  IndexedDB, since no page is open to do it.
- A closed note can't say whether it holds typing the server lacks, so each device keeps a list of
  the notes that do, and Sign out asks before it discards their typing or a waiting write.
- Whether Expo DOM keeps IndexedDB across launches on iOS is unverified.
- A tab closed within a moment of typing may lose that last keystroke batch before IndexedDB
  writes it.
- The server stores one document per note and replays it on each sync; a very long-lived note's
  document grows with its history.
