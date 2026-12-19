# 0013. Offline uses libraries, not our own sync

Status: Accepted, landing in the rebuild, 2026-12-19

## Context

Offline editing had its own save queue and block-by-block merge, about 1,200 lines across editor,
client and phone, with a conflict prompt.

## Decision

- Note bodies are **Yjs** documents: `@platejs/yjs` in the editor and `y-indexeddb` on the device.
  Updates merge without prompts.
- Every other write is a TanStack Query mutation that pauses offline and is persisted, then resumes.
- The extension and share sheet keep their small save queues.

## Consequences

- The block merge and its conflict prompt go away.
- The server stores Yjs updates per file and serves the merged state.
