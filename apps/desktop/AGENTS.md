# apps/desktop

The Mac app: an Electron window on the site's `/workspace` (`docs/adr/0033`).

## Gotchas

- **The renderer is a web page and nothing more**: no node integration, no preload powers beyond
  the menu and updater bridge.
- **Every web contents is pinned to the site's origin**, compared by its parts.
- **Fuses are off for anything that runs other code as the app.**
- **The .app is signed with the hardened runtime and notarized.** The notary key lives outside the
  checkout.
- **It releases in one command on the owner's machine** (`pnpm release`). Agents run
  `pnpm release --check` only.
- **Updates come from GitHub's latest release through electron-updater** and wait for a click.
- **The shell's plumbing is copied from kyh/init and diverges on purpose.**
