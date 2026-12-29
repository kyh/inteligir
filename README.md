# Inteligir

> Your Obsidian vault, open to Claude and other agents.

Inteligir is a small server you deploy to your own Vercel account. It keeps a synced copy of one
Obsidian vault, so an agent in the cloud can search, read and edit your notes while your computer is
off. Web pages can be saved into the vault too.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir&root-directory=apps%2Fweb&project-name=inteligir&repository-name=inteligir&env=OWNER_PASSWORD&envDescription=The%20password%20you%27ll%20sign%20in%20with.%2012%20characters%20or%20more.&envLink=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir%23set-it-up&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%2C%22protocol%22%3A%22storage%22%7D%5D)

- **Any agent.** Claude on the web and your phone, or anything else that speaks MCP. An agent signs
  in through your browser, or uses a key when it can't.
- **Your devices get the changes.** Obsidian's own sync client does the syncing.
- **Careful with your notes.** It starts read-only. An edit is refused when the note changed since
  the agent read it, and a copy with files missing is never synced back.
- **Bookmarks.** Save a page from your browser, your phone or an agent, and have your X bookmarks
  come in by themselves. Their text and images become notes in `Bookmarks`.

## Set it up

You need [Obsidian Sync](https://obsidian.md/sync) and a [Vercel](https://vercel.com) account. The
free Hobby plan is enough to start.

1. **Copy your vault's folder somewhere safe.** Obsidian's sync client is in beta.
2. **Deploy** with the button. Vercel copies this repository to your GitHub, makes a Postgres database
   and asks for one thing: `OWNER_PASSWORD`, the password you'll sign in with, 12 characters or more.
3. **Open your site, choose Open your vault and sign in.** Then sign in to Obsidian there and choose
   the vault.
4. **Connect Claude.** In Claude, open Settings › Connectors, add a custom connector and paste the
   address the page shows.
5. **Turn on two-way sync** once reading works. Until then agents only read.

### Other agents

An agent that can sign in through a browser takes the same address as a remote MCP server. For one
that can't, make a key on the page and send it as `Authorization: Bearer vault_…`. That key can read
and change the whole vault, so treat it like a password.

## Save pages

A saved page is a note in `Bookmarks`, with its images beside it, shrunk so a small Sync plan lasts.
Saving a link twice keeps the first note. A page your server can't read, such as one behind a
sign-in, is saved as its link, and saving it again from your browser fills it in.

### In your browser

The extension saves the page you're on as you see it, signed in or not. It works in Chrome, Edge,
Brave and Arc. It isn't in a store yet, so build it:

1. Run `pnpm install`, then `pnpm -F @repo/extension build`.
2. On `chrome://extensions`, turn on Developer mode, press Load unpacked and pick
   `apps/extension/.output/chrome-mv3`.
3. Give it your site's address and a save key, which you make on the dashboard under Bookmarks.

### On Android

Open your site in Chrome, then choose Add to Home screen and Install from the menu. The site is then
in every app's Share menu.

### Anywhere else

Ask Claude, or any connected agent, to save a link. An app or script can send one as a webhook, with
a save key, which adds pages and nothing else:

```sh
curl https://your-site.vercel.app/api/save \
  -H 'authorization: Bearer save_…' -H 'content-type: application/json' \
  -d '{"url": "https://example.com/soil", "tags": ["garden"]}'
```

Your server reads the page at `url`. To send the page yourself, add `html`, or `article` as Markdown.
`title`, `description` and `savedAt` are taken too. `201` is a new note and `200` a page saved
already. `503` means the vault takes no changes just now, so send it again later.

## Connect other apps

Once your vault is connected, open Bookmarks on the dashboard and find Connections. Your server looks for new
bookmarks every hour, and at once when you press Check now.

### X

X lets an app read bookmarks for money, and cheaply only when the app belongs to the account itself.
So you make your own:

1. Sign in to [X's developer console](https://console.x.com) with the account whose bookmarks you
   want, buy credits and make an app.
2. In its user authentication settings, choose Web App and Read, and paste the callback address the
   dashboard shows.
3. Paste the app's OAuth 2.0 client ID and client secret on the dashboard, and let it in at X.

[Reading a bookmark costs $0.001](https://docs.x.com/x-api/getting-started/pricing), once a day for
each one read. Your server reads the newest 20 again each day, so expect about $1 a month, and up to
$0.80 once for the bookmarks you have. X shows an app the newest 800 only.

### TikTok

TikTok [only lets apps read favorites in Europe](https://developers.tiktok.com/products/data-portability-api),
so new ones don't come in by themselves. Share a video to your site to save its caption and cover.
For the favorites you have, download your data from TikTok as JSON and choose the file on the
dashboard. A long list takes some hours.

### Anything that sends webhooks

IFTTT, Zapier, Make and the like can call the save address above whenever something happens in an app
they know.

## Good to know

- **Undo is Obsidian's.** Its [version history](https://obsidian.md/help/sync/version-history) keeps
  old versions and deleted files, for a month on Sync Standard and a year on Plus.
- **Your notes stay between you, Obsidian, your Vercel account and the agents you let in.** Nothing
  is sent to the makers of Inteligir.
- **Your server can read the vault**, even if it's end-to-end encrypted in Obsidian. The copy and
  Obsidian's sign-in token are on a disk in your Vercel account. Removing the vault on the page
  deletes both.
- **When syncing pauses**, the page says why. More than 20 deletions arriving in an hour pause it.
- **Copy bookmarks for yourself only.** X's and TikTok's terms limit what may be done with what is on
  them, and X asks that a copy goes when its post does. Your notes are yours to delete.
- **The first call after a rest takes a few seconds.** The server sleeps when nothing uses it.
- **Costs.** Hobby includes 5 hours of active sandbox time a month and never bills you. If you run
  out, the vault stops answering until 30 days are up, or until you upgrade.
- **To change the password**, change `OWNER_PASSWORD` on Vercel and redeploy. Every browser is
  signed out.

## Update

Your copy doesn't update by itself. This replaces its files with the latest, so keep changes of your
own on a branch:

```sh
git fetch https://github.com/kyh/inteligir main
git read-tree -u --reset FETCH_HEAD
git commit -m "Update Inteligir" && git push
```

Vercel then deploys it and updates the database's tables.

## Work on it

You need [pnpm](https://pnpm.io/installation), at the version `packageManager` names in `package.json`, and a platform the Supabase CLI's [native runtime](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes) supports, for the local database.

```sh
pnpm install && pnpm bootstrap --yes # writes .env, starts Postgres and makes its tables
pnpm dev:web                         # http://localhost:3000
```

Sign in with the `OWNER_PASSWORD` in `.env`. A stand-in plays Obsidian: any email signs in with
`right password`.

- `apps/web`: the Next.js app, with the home page, the dashboard and every route (`pnpm dev:web`)
- `apps/extension`: the browser extension (`pnpm dev:extension`)
- `packages`: the API contract and its implementation, the engine that syncs the vault, the reader that turns a web page into Markdown, the database schema, and the shared UI

[`AGENTS.md`](./AGENTS.md) has the rest: the commands, how the code is laid out, and how to check a change. It is written for coding agents, and people can read it too.

[MIT](LICENSE). Not made by or connected to Obsidian.
