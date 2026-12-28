# @repo/extension: save the page you're on

The Chromium extension (Chrome, Arc, Brave, Edge, Vivaldi). Its toolbar button saves the page you're
on, as you see it, to your own Inteligir site; right-click a page or a link to do the same. The site
turns the page into a note with its images (`packages/service/src/pages`). A save is kept in the
browser until the site has it. Its rules are in [`AGENTS.md`](AGENTS.md).

## Connect it

Its options page opens when it is installed. Enter your site's address and a save key made on the
site. The browser then asks whether the extension may reach that one address.

## Layout

```
wxt.config.ts        the build: the manifest, the bundled packages' licences, the store zip's checks
src/manifest.ts      the manifest
src/entrypoints/     the worker, the script that reads a page, and the options page
src/background/      the button, the menus and the badge
src/capture/         the page as the tab shows it, without scripts or anything typed into it
src/save-queue.ts    saves waiting for the site
src/site.ts          the call that saves
src/connection.ts    the site's address and key
```

## On this machine

`pnpm --filter @repo/extension build` writes `.output/chrome-mv3`. Load it on `chrome://extensions`
with Developer mode on. That build can also save to `http://localhost`. `pnpm --filter
@repo/extension zip` writes the Web Store's zip, which can't.
