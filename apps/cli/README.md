# @repo/cli

The `inteligir` command: your workspace's tools, from a shell. Its decisions are
this package's [`AGENTS.md`](AGENTS.md), and the repo's commands
`docs/development.md`.

```sh
pnpm cli sign-in --site http://localhost:5174       # against pnpm dev:web; the site by default
pnpm cli tools                                      # what you can run (--json for a script)
pnpm cli search_workspace --help                      # what a tool takes
pnpm cli search_workspace --query "garden plans"      # one flag per argument
pnpm cli create_note --input '{"title":"Plans","markdown":"- soil"}'   # or one JSON object
pnpm cli read_item --id <id> --field view.markdown  # one value of the answer
pnpm cli whoami
pnpm cli sign-out
```

Signing in shows a code and opens `/connect/device` to allow it; approve as the
seeded login. Exit codes: 0 answered, 1 refused or unreachable, 2 a usage
error, signed out, or too old for the site.

## Layout

```
src/main.ts            the entry: process arguments in, an exit code out
src/commands.ts        sign-in, sign-out, whoami, tools and running a tool, and the exit codes
src/command-tools.ts   the tools: the contract's rows tagged mcp.tool, with their inputs
src/tool-args.ts       a tool's flags, and the flags given into its input
src/device-sign-in.ts  asking for a code and waiting until it is allowed
src/workspace-link.ts    the oRPC link to /v1, with the bearer and the build
src/credentials.ts     the one file the sign-in is kept in
src/output.ts          an answer printed whole or by --field
src/product.ts         the version, the build header and the user agent
```
