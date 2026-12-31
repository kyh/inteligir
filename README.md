# Inteligir

> Your Obsidian vault, open to Claude and other agents.

Inteligir is a small site you deploy to your own Vercel account, and a plugin for Obsidian. The
plugin keeps your vault and the site's copy the same, so an agent in the cloud can search, read and
edit your notes while your computer is off. Web pages can be saved into the vault too.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir&root-directory=apps%2Fweb&project-name=inteligir&repository-name=inteligir&env=OWNER_PASSWORD&envDescription=The%20password%20you%27ll%20sign%20in%20with.%2012%20characters%20or%20more.&envLink=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir%23set-it-up&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22tursocloud%22%2C%22productSlug%22%3A%22database%22%2C%22protocol%22%3A%22storage%22%7D%5D)

- **Any agent.** Claude on the web and your phone, or anything else that speaks MCP. An agent signs
  in through your browser, or uses a key when it can't.
- **Your devices stay in step.** The plugin works on computers, phones and tablets. A change reaches
  a device within half a minute while Obsidian's window is showing there, or when it next is.
- **Careful with your notes.** Edits to different lines of one note are merged. When two change the
  same lines, both versions are kept. A burst of deletions waits until you confirm it.
- **Search by meaning.** Ask for a note in your own words, in Obsidian or through an agent, and see
  the notes related to the one you have open. It is off until you turn it on.
- **Bookmarks.** Save a page from your browser, your phone or an agent, and have your X bookmarks
  come in by themselves. Their text and images become notes in `Bookmarks`.

## Set it up

You need a [Vercel](https://vercel.com) account, where the free Hobby plan is enough to start, and
Obsidian 1.11.4 or later.

1. **Copy your vault's folder somewhere safe.** The plugin is new.
2. **Deploy** with the button. Vercel copies this repository to your GitHub, makes a Turso database
   and asks for one thing: `OWNER_PASSWORD`, the password you'll sign in with, 12 characters or more.
3. **[Install the plugin](#in-obsidian)** in Obsidian, on each device you want to sync.
4. **Connect each device.** On the device, open your site and choose Open your vault. Sign in, name
   the device under Devices and press Connect, then Open Obsidian. Obsidian asks before it sends
   anything.
5. **Connect Claude.** In Claude, open Settings › Connectors, add a custom connector and paste the
   address from your site's Agents page.

### In Obsidian

The plugin isn't in Obsidian's own directory yet, so another plugin, BRAT, installs it and keeps it up
to date:

1. In Obsidian, open Settings › Community plugins, then find and install
   [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. Run its command "Add a beta plugin for testing", give it `kyh/inteligir` and choose the latest
   version.
3. Turn on Inteligir under Community plugins.

It needs an Inteligir site, yours or one you trust, and a device key from that site. It sends the
names and text of your notes there and nowhere else, and reports nothing to anyone. Its status bar and
settings say when it last synced.

**What syncs:** notes, canvases, bases and other text files up to 2 MB each. Pictures, PDFs and other
attachments stay on your devices, as do Obsidian's settings and hidden files. The images of pages you
save do reach your devices.

**With another sync:** Obsidian Sync or iCloud can keep running. It still carries your attachments. Of the
devices it already keeps level, only one needs this plugin.

### Search by meaning

Turn it on in the plugin's settings. Your site then reads every note, and each one again when it
changes. In Obsidian's command palette:

- **Show related notes** lists, in the sidebar, the notes on what the open one is about.
- **Search by meaning** finds notes from a description, whichever words they use.

Agents search the same way, with `search_notes` and `find_related_notes`.

For this, your site sends the text of your notes to OpenAI's `text-embedding-3-small` through
[Vercel's AI Gateway](https://vercel.com/docs/ai-gateway), on your Vercel account, and asks that it
isn't used to train models. It costs [$0.02 for a million tokens](https://vercel.com/ai-gateway/models/text-embedding-3-small),
or roughly 750,000 words. Turning it off deletes what your site made of the notes.

### Other agents

An agent that can sign in through a browser takes the same address as a remote MCP server. For one
that can't, make a key on the page and send it as `Authorization: Bearer vault_…`. That key can read
and change the whole vault, so treat it like a password.

## Save pages

A saved page is a note in `Bookmarks`, with its images beside it, shrunk to save space.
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
already.

## Connect other apps

Open Bookmarks on the dashboard and find Connections. Your server looks for new bookmarks every hour,
and at once when you press Check now.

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

- **Undo is Obsidian's.** Its [file recovery](https://obsidian.md/help/plugins/file-recovery) keeps
  earlier versions of a note on each device, for a week unless you change that. A note deleted
  elsewhere goes to the trash you chose in Obsidian's settings.
- **Your notes stay between you, your Vercel account and the agents you let in**, and OpenAI while
  [search by meaning](#search-by-meaning) is on. Nothing is sent to the makers of Inteligir.
- **Your server can read your notes.** They are in your site's database, as text. Deleting the
  copy on the dashboard deletes them there and leaves the ones on your devices.
- **Deletions are checked.** The plugin asks before it passes on notes that vanished while Obsidian was
  closed, or more than 20 deleted within a minute.
- **A phone syncs while Obsidian is open.** Phones stop apps in the background.
- **Copy bookmarks for yourself only.** X's and TikTok's terms limit what may be done with what is on
  them, and X asks that a copy goes when its post does. Your notes are yours to delete.
- **Costs.** The free plans of Vercel and Turso cover a vault of ordinary size.
  [Turso's](https://turso.tech/pricing) holds 5 GB, saved images included.
- **To change the password**, change `OWNER_PASSWORD` on Vercel and redeploy. Every browser is
  signed out.

## Host it for others

One site can give everyone an account of their own, with keys and connections nobody else on it sees,
and a vault in a database of its own. Deploy it as above, then in the Vercel project's settings:

1. Set `RESEND_API_KEY` to a key from [Resend](https://resend.com), and `ACCOUNTS_EMAIL_FROM` to a
   sender on a domain you verified there, such as `Inteligir <hello@example.com>`.
2. Let the site make databases at [Turso](https://docs.turso.tech/cli). Set `TURSO_ORG` to your
   organization's slug, which `turso org list` shows, `TURSO_API_TOKEN` to what
   `turso auth api-tokens mint inteligir --org <slug>` prints, and `TURSO_AUTH_TOKEN` to what
   `turso group tokens create <group>` prints for the group the site's database is in, since a token
   for that database alone opens no other.
3. Remove `OWNER_PASSWORD` and redeploy. While it is set, the site has one owner. That owner can't sign
   in after this, so first delete the site's copy, the keys and the connections on the dashboard.

To try it before you let everyone in, set `ACCOUNTS_ONLY_FOR` to the addresses that may make an account,
with commas between them. Remove it and redeploy to open the site to anyone.

People then sign in with a code sent to their email. Someone new also picks a username, which names their
database, `inteligir-ada` for `ada`, and can't change later. Each holds 1 GB, and its owner can delete
it, database and all, on the Vault page. Turso's free plan has 100 databases, one for each person and two
for the site, and its paid plans have no such limit. **You can read their notes**, so put your own name,
contact and promises in `apps/web/src/lib/site-config.ts` and in the pages at `/privacy` and `/terms`.

You pay for everyone's [search by meaning](#search-by-meaning), which each person turns on for
themselves. Set the project a
[budget](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) for Vercel's AI Gateway,
so that nobody can spend more than you allow.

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

You need [pnpm](https://pnpm.io/installation), at the version `packageManager` names in `package.json`. The local database is a file.

```sh
pnpm install && pnpm bootstrap --yes # writes .env and makes the local database
pnpm dev:web                         # http://localhost:3000
```

Sign in with the `OWNER_PASSWORD` in `.env`. To try the plugin, run `pnpm -F @repo/obsidian build` and
copy the two files in `apps/obsidian/dist` to `.obsidian/plugins/inteligir` in a test vault.

- `apps/web`: the Next.js app, with the home page, the dashboard and every route (`pnpm dev:web`)
- `apps/extension`: the browser extension (`pnpm dev:extension`)
- `apps/obsidian`: the Obsidian plugin
- `packages`: the API contract and its implementation, the sync that runs on a device, the reader that turns a web page into Markdown, the database schema, and the shared UI

[`AGENTS.md`](./AGENTS.md) has the rest: the commands, how the code is laid out, and how to check a change. It is written for coding agents, and people can read it too.

[MIT](LICENSE). Not made by or connected to Obsidian.
