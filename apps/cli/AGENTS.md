# apps/cli

The `inteligir` command: an oRPC client of `/v1` whose commands are the contract's tagged tools.

## Gotchas

- **Commands, flags and help are citty's; messages go to stderr through consola.** Answers print as
  JSON on stdout.
- **It signs in by device code** at `/connect/device` and keeps one file,
  `$XDG_CONFIG_HOME/inteligir/credentials.json`, mode 0600.
- **A tool's flags are its input schema's properties.**
- **It runs on Node 24+**, so its `@types/node` is its own `^24`.
- **It ships as one Vite-bundled file**, `dist/inteligir.js`.
