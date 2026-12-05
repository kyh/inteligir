# Decisions: @repo/cli

The `inteligir` command: the library's tools as commands, for a person at a
shell or a script. It holds no tool of its own, so the contract's procedures
tagged `mcp.tool` are its whole surface (`packages/service/AGENTS.md` § The
connector).

- **The command is an oRPC client of `/v1` over `@repo/contract`, as every app
  is, and its commands are the rows tagged `mcp.tool`, with no per-tool code.**
  The connector's tools are those rows too, so the command does what an
  assistant does and nothing it can't (owner decision: a thin wrapper, on the
  conventions the apps call by); a new tool reaches it in its next build.
  `apps/cli/src/command-tools.ts`.
- **Commands, flags and help are citty's, and what it says to a person is
  consola's, on stderr**, as the vibedgames command's. stdout holds only the
  answer, so a pipe reads nothing else. `apps/cli/src/commands.ts`.
- **It signs in by a device code the person allows at `/connect/device`, held
  as a Better Auth session's bearer.** `/v1` admits Better Auth's sessions
  alone (`packages/service/AGENTS.md` § Every device signs in with Better
  Auth's own session), a code needs no listener or port, and the person signs
  it out in Settings › Account › Devices like any device.
  `apps/cli/src/device-sign-in.ts`.
- **A poll's answer is read by RFC 8628's codes, and a site that doesn't answer
  is waited through.** A 5xx, a page that isn't JSON or `server_error` polls
  again at the same pace until the code's time runs out, only `expired_token`
  says it ran out, and a code with no wait (`invalid_grant`) stops at once by
  name, since a blip while the person approves is not an expired code.
  `apps/cli/src/device-sign-in.ts`.
- **What it keeps is one file, `$XDG_CONFIG_HOME/inteligir/credentials.json`
  (`~/.config` unset), written 0600 under a 0700 folder: the site, the email
  and the bearer.** The bearer is the person's library for as long as a session
  lasts, so no other account on the machine reads it.
  `apps/cli/src/credentials.ts`.
- **A tool's flags are its input schema's properties: text where the schema
  says a string, JSON elsewhere, or `--input` one JSON object whole, and a
  write's `opId` is the command's to fill.** A title of `42` stays text, a list
  or a number needs no quoting rules of our own, and a retry of one run stays
  one write. `apps/cli/src/tool-args.ts`.
- **An answer prints as JSON, a string bare, and `--field` prints one value by
  a dotted path; a refusal goes to stderr with exit 1, and a usage error, a
  missing sign-in or a build under the floor exits 2.** A script pipes the
  answer to `jq` or takes one id with no `jq`, and tells a refusal from a typo.
  `apps/cli/src/output.ts`.
- **It runs on Node 24 and up, so its `@types/node` is its own `^24`, not the
  catalog's.** The repo's scripts run on the Node 26 pnpm downloads, but the
  command runs on a person's own, and types newer than that floor let a
  25+-only API typecheck here and throw there. `apps/cli/package.json`.
- **It names itself `command` in `x-inteligir-build`, at the root's version, so
  `/v1`'s floor turns an old one away.** A contract change behind the floor
  then breaks the command the way it breaks the apps, with "Update it".
  `apps/cli/src/product.ts`.
- **It ships as one file Vite bundles, `dist/inteligir.js`, with every
  dependency inlined.** The contract and the tool rows are TypeScript Node
  won't strip under `node_modules`, and one file installs with nothing beside
  it. `apps/cli/vite.config.ts`.
