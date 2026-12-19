# packages/views

Views and property editors, drawn the same on web, Mac and iPhone. Decisions: `docs/adr/0009`,
`0015`.

- **Data and actions come in from the host.** A view takes its files and property types as props
  and calls the `ViewHost` for every write, open or prompt. No query, router or oRPC import here.
- **The view engine is `@repo/contract/workspace/views`.** This package only draws its answer.
