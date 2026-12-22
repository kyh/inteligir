# packages/contract

The client-safe oRPC contract and the workspace model every surface parses. Decisions:
`docs/adr/0016`, `0005`–`0010`.

## Gotchas

- **Only `src/rpc/` imports `@orpc/*`.** Everything else stays platform-neutral: no node, react,
  server or drizzle imports, no `crypto` global.
- **The persisted node set is spelled here, below the editor, and it is strict.**
- **One fake server (`test-support/fake-workspace.test-utils.ts`) answers every client's suites**, held to
  the real one by shared conformance cases. Change both together.
- **The tool table (`workspace-contract.ts`) names each tool and describes its effect**; agents read
  those descriptions, so write them for a model.
- **A url is read by the platform's `URL`**, and its key is computed here (`files/file-url.ts`).
