# @repo/desktop — the Mac app

A window on the workspace tab the site serves at `/workspace`
([`apps/web/src/workspace`](../web/src/workspace/AGENTS.md)), with a menu and
electron-updater. The shell is Electron: a main process and a sandboxed preload
around the site, bundled by electron-vite and packed by electron-builder. It
bundles no page and runs no server, and keeps nothing of the workspace: the page
signs in, reads and writes as a browser tab does, so the app needs a
connection. Its decisions are this app's [`AGENTS.md`](AGENTS.md).

## Layout

```
src/main/       the main process: the window and its origin pin, the menu, the updater
src/preload/    the sandboxed preload: window.desktopBridge, on the site's origin only
src/shared/     what the two share: the bridge's commands, events and update states
resources/      the icon, and the Assets.car compiled from the phone's app.icon
scripts/        the release and its notes, TypeScript node runs as it stands
```

## Seams

The page reaches the shell only for its update: three commands
(`check-for-updates`, `download-update`, `install-update`) and one
`update-state` event, over `window.desktopBridge`
(`src/shared/bridge.ts`), which the page parses
(`apps/web/src/workspace/shell/desktop-bridge.ts`).

## Testing and the dev loop

```bash
pnpm dev:web          # the local app, which the dev window opens
pnpm dev              # electron-vite dev: the shell built and launched on localhost:5174/workspace
```

An edit to the page reaches the window once `pnpm dev:web` rebuilt it and the
window reloads (⌘R); an edit to main or the preload rebuilds and relaunches the
shell. A dev window has Chromium's DevTools in its View menu. `pnpm test`
covers the origin pin, the download path and the update session; the packaged
app is the owner's Mac smoke (`docs/releasing.md` § 5).

## Releasing

From the repo root, on the owner's Mac:

```bash
pnpm release --check   # every check at once, builds nothing: the only form an agent runs
pnpm release --pack    # the signed, notarized pack alone → .output/bin, nothing published
pnpm release           # checks, packs, then publishes v<version> to GitHub's releases
```

`scripts/release.ts` checks the version, the tag, the tree, main, the
changelog's notes (`scripts/release-notes.ts`), the Developer ID identity and
the notary key, and reports every failure at once. It runs `electron-vite
build`, then electron-builder on `electron-builder.yml`, which signs with the
hardened runtime and notarizes the app; it notarizes and staples the dmg,
rewrites the dmg's sha512 and size in `latest-mac.yml`, verifies the app, and
refuses to finish without the dmg, the zip, its blockmap and `latest-mac.yml`.
The release goes up as a draft, published as latest only once every asset
uploaded. The npm packages' notices are Vite's
(`.output/app/main/notices/npm-packages.md`); Chromium's ship inside Electron.
The keys and the whole release are `docs/releasing.md`.
