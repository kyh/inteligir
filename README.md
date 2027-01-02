# Inteligir

> Your Obsidian vault, open to Claude and other agents.

Inteligir is a site and a plugin for Obsidian. You keep writing in Obsidian, in plain Markdown files,
and the plugin keeps your computers, your phone and the site's copy the same. So agents can work in your
notes while your computer is off, you can edit them in any browser, and what you save elsewhere comes in
and is filed the way you say.

Use it at [inteligir.com](https://www.inteligir.com), or run the same site on your own Vercel account,
for yourself or for others. Everyone on a site has an account of their own, and a vault in a database
of its own.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir&root-directory=apps%2Fweb&project-name=inteligir&repository-name=inteligir&env=TURSO_ORG,TURSO_API_TOKEN&envDescription=The%20two%20settings%20you%20made%20at%20Turso%2C%20which%20keeps%20the%20notes.&envLink=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir%23set-it-up)

- **Any agent.** Claude on the web and your phone, or anything else that speaks MCP. An agent signs
  in through your browser, or uses a key when it can't.
- **Your devices stay in step.** The plugin works on computers, phones and tablets. A change reaches
  a device within half a minute while Obsidian's window is showing there, or when it next is.
- **Any browser.** Find, read and edit your notes on the site, wherever Obsidian isn't installed.
- **Careful with your notes.** Edits to different lines of one note are merged. When two change the
  same lines, both versions are kept. A burst of deletions waits until you confirm it.
- **Search by meaning.** Ask for a note in your own words, in Obsidian or through an agent, and see
  the notes related to the one you have open. It is off until you turn it on.
- **Topic pages.** Name a topic and get a page on it from what your notes say, where every sentence
  links the notes behind it.
- **Plugins.** Save a page from your browser, your phone or an agent, and have your X and Raindrop
  bookmarks come in by themselves. Their text and images become notes in `Bookmarks`.
- **Workflows.** Say in your own words what to do with your notes when something comes in: a bookmark, a
  page you saved, or whatever another app sends. See what each run did, and undo it.

## Start

You need Obsidian 1.11.4 or later.

1. **Copy your vault's folder somewhere safe.** The plugin is new.
2. **Sign up** at [inteligir.com](https://www.inteligir.com), which isn't open to everyone yet, or at
   [a site of your own](#set-it-up), with a code sent to your email. The username you pick can't change
   later.
3. **[Install the plugin](#in-obsidian)** in Obsidian, on each device you want to sync.
4. **Connect each device.** On the device, sign in to the site, name the device under Devices and press
   Connect, then Open Obsidian. Obsidian asks before it sends anything.
5. **Connect Claude.** In Claude, open Settings › Connectors, add a custom connector and paste the
   address from the site's Agents page.

### In Obsidian

The plugin isn't in Obsidian's own directory yet, so another plugin, BRAT, installs it and keeps it up
to date:

1. In Obsidian, open Settings › Community plugins, then find and install
   [BRAT](https://github.com/TfTHacker/obsidian42-brat).
2. Run its command "Add a beta plugin for testing", give it `kyh/inteligir` and choose the latest
   version.
3. Turn on Inteligir under Community plugins.

Without BRAT, download `main.js` and `manifest.json` from the
[latest release](https://github.com/kyh/inteligir/releases/latest) into `.obsidian/plugins/inteligir` in
your vault, and turn it on the same way. It then stays at that version until you replace the files.

It needs an account on an Inteligir site, yours or one you trust, and a device key from that site. It
sends your notes and attachments there and nowhere else, and reports nothing to anyone. Its
status bar and settings say when it last synced.

**What syncs:** notes, canvases, bases and other text files up to 2 MB each, and pictures, PDFs and other
attachments up to 5 MB each. **Sync attachments** in the plugin's settings says whether a device sends its
own. Obsidian's settings and hidden files stay on each device.

**On a phone:** iOS and Android stop Obsidian in the background, so a phone syncs while Obsidian is open.
The plugin keeps the screen on during a long sync. The command **Sync now** says how it went. It hasn't
been tried on an iPhone or iPad yet.

**With another sync:** Obsidian Sync or iCloud can keep running. Of the devices it already keeps level,
only one needs this plugin.

### In a browser

Open Notes on the dashboard to find a note, read it and edit its Markdown. If it changed in Obsidian
meanwhile, both edits are merged, or yours is kept beside it when they touch the same lines. Attachments
don't show there.

### Search by meaning

Turn it on in the plugin's settings. The site then reads every note, and each one again when it
changes. In Obsidian's command palette:

- **Show related notes** lists, in the sidebar, the notes on what the open one is about.
- **Search by meaning** finds notes from a description, whichever words they use.

Agents search the same way, with `search_notes` and `find_related_notes`.

For this, the site sends the text of your notes to OpenAI's `text-embedding-3-small` through
[Vercel's AI Gateway](https://vercel.com/docs/ai-gateway), and asks that it isn't used to train
models. Whoever runs the site pays
[$0.02 for a million tokens](https://vercel.com/ai-gateway/models/text-embedding-3-small), or roughly
750,000 words. Turning it off deletes what the site made of the notes.

### Topic pages

With search by meaning on, the command **Write topic page** asks for a topic and writes a page on it in
`Topics`, from what your notes say. Each sentence has footnotes that link the notes behind it. A page
changes only when you write it again, which replaces all of it. An agent can write such a page itself,
with `search_notes` and `create_note`.

For each page, the site sends the names of the notes nearest to the topic, and up to 40 passages of
them, to Anthropic's Claude Sonnet 5.6, also through the gateway and not for training. Whoever runs the
site pays [$2 for a million tokens read and $10 for a million
written](https://vercel.com/ai-gateway/models/claude-sonnet-5.6), which should come to less than $0.15 a page.

### Other agents

An agent that can sign in through a browser takes the same address as a remote MCP server. For one
that can't, make a key on the page and send it as `Authorization: Bearer vault_…`. That key can read
and change the whole vault, so treat it like a password.

## Save pages

A saved page is a note in `Bookmarks`, with its images beside it, shrunk to save space.
Saving a link twice keeps the first note. A page the site can't read, such as one behind a
sign-in, is saved as its link, and saving it again from your browser fills it in.

### In your browser

The extension saves the page you're on as you see it, signed in or not. It works in Chrome, Edge,
Brave and Arc. It isn't in a store yet, so build it:

1. Run `pnpm install`, then `pnpm -F @repo/extension build`.
2. On `chrome://extensions`, turn on Developer mode, press Load unpacked and pick
   `apps/extension/.output/chrome-mv3`.
3. Give it the site's address and a save key, which you make on the dashboard under Plugins.

### On Android

Open the site in Chrome, then choose Add to Home screen and Install from the menu. The site is then
in every app's Share menu.

### Anywhere else

Ask Claude, or any connected agent, to save a link. An app or script can send one as a webhook, with
a save key, which adds pages and nothing else:

```sh
curl https://www.inteligir.com/api/save \
  -H 'authorization: Bearer save_…' -H 'content-type: application/json' \
  -d '{"url": "https://example.com/soil", "tags": ["garden"]}'
```

The site reads the page at `url`. To send the page yourself, add `html`, or `article` as Markdown.
`title`, `description` and `savedAt` are taken too. `201` is a new note and `200` a page saved
already.

## Plugins

Open Plugins on the dashboard. The site looks for new bookmarks every hour, and at once when you press
Check now.

### X

X lets an app read bookmarks for money, and cheaply only when the app belongs to the account itself.
So you make your own:

1. Sign in to [X's developer console](https://console.x.com) with the account whose bookmarks you
   want, buy credits and make an app.
2. In its user authentication settings, choose Web App and Read, and paste the callback address the
   dashboard shows.
3. Paste the app's OAuth 2.0 client ID and client secret on the dashboard, and let it in at X.

[Reading a bookmark costs $0.001](https://docs.x.com/x-api/getting-started/pricing), once a day for
each one read. The site reads the newest 20 again each day, so expect about $1 a month, and up to
$0.80 once for the bookmarks you have. X shows an app the newest 800 only.

### Raindrop

On [Raindrop's integrations page](https://app.raindrop.io/settings/integrations), create an app, have it
make a test token and paste that on the dashboard. It opens your account alone. Each bookmark keeps your
note and tags.

### TikTok

TikTok [only lets apps read favorites in Europe](https://developers.tiktok.com/products/data-portability-api),
so new ones don't come in by themselves. Share a video to the site to save its caption and cover.
For the favorites you have, download your data from TikTok as JSON and choose the file on the
dashboard. A long list takes some hours.

### Anything that sends webhooks

IFTTT, Zapier, Make and the like can call the save address above to keep a page. To have a workflow act
on what they send, make an address for each under Webhooks, and have them send anything to it:

```sh
curl https://www.inteligir.com/api/hooks/hook_… -d '{"title": "Ada wrote through the contact form"}'
```

Whoever has the address can start your workflows, so keep it to yourself. It takes 100 KB at a time.

## Workflows

Open Workflows on the dashboard and start from one that is there. Its steps are on a canvas, where you
add, drag and connect them:

- **When** is what starts it: a new bookmark on X or in Raindrop, a page you save, or a webhook.
- **Look for words** goes one way if what came in has one of your words, and the other if not.
- **Ask** has Claude answer a question of yours with yes or no, and goes that way.
- **Do** has Claude change your notes as you say, in the folders you choose.

**Try it** shows what it would do with the last thing that came in, and changes nothing. Then turn it on.

**What keeps it safe:** a step changes at most 30 notes, only in the folders you chose and the note that
came in, and removes at most five, if you let it. You can undo a run for 30 days, except in notes that
changed since. A workflow pauses after five failed runs in a row, or 200 in a day. Agents can't set up
workflows: only you can, on the site.

For each Ask and Do, the site sends what came in and the notes Claude looks at to Anthropic's Claude
Sonnet 5.6, as for [topic pages](#topic-pages). Whoever runs the site pays, up to $5 a month for each
person.

## Good to know

- **Undo is Obsidian's.** Its [file recovery](https://obsidian.md/help/plugins/file-recovery) keeps
  earlier versions of a note on each device, for a week unless you change that. A note deleted
  elsewhere goes to the trash you chose in Obsidian's settings.
- **Your notes stay between you, the site and the agents you let in**, OpenAI while
  [search by meaning](#search-by-meaning) is on, and Anthropic for the
  [topic pages](#topic-pages) you ask for and the [workflows](#workflows) you turn on. A site of your own sends nothing to the makers of
  Inteligir.
- **Whoever runs the site can read your notes.** They are in its databases, as text. Deleting the copy
  on the dashboard deletes them there and leaves the ones on your devices. Deleting your account takes
  everything else with it.
- **An account holds 1 GB**, saved images included.
- **Deletions are checked.** The plugin asks before it passes on notes that vanished while Obsidian was
  closed, or more than 20 deleted within a minute.
- **A phone syncs while Obsidian is open.** Phones stop apps in the background.
- **Copy bookmarks for yourself only.** X's and TikTok's terms limit what may be done with what is on
  them, and X asks that a copy goes when its post does. Your notes are yours to delete.

## Set it up

A site of your own is this one, on your Vercel account. The free plans of [Vercel](https://vercel.com)
and [Turso](https://turso.tech/pricing), which keeps the databases, are enough to start. Turso's holds
5 GB in 100 databases: one for each person and two for the site.

1. **Make a home for the databases at Turso.** Install
   [its command line tool](https://docs.turso.tech/cli), then run these:

   ```sh
   turso auth signup # or: turso auth login
   turso group create inteligir --location aws-us-east-1 # Virginia, where Vercel runs the site
   ```

   The free plan has one group. If you have one already, put its name and location in
   `packages/db/src/turso.ts` in your copy of this repository, and use its name below.

2. **Deploy** with the button at the top. Vercel copies this repository to your GitHub and asks for two
   settings:

   | Setting           | What it is                             | What prints it                                                                      |
   | ----------------- | -------------------------------------- | ----------------------------------------------------------------------------------- |
   | `TURSO_ORG`       | your organization's slug               | `turso org list`                                                                    |
   | `TURSO_API_TOKEN` | makes, opens and deletes the databases | `turso auth api-tokens mint inteligir --org <slug> --group inteligir --full-access` |

   The token opens everybody's notes, and any other app's databases in the same group, so keep it to
   yourself.

3. **Sign up** on your site. Nothing sends email yet, so the code is in the site's logs: open the
   project on Vercel, then Logs. Then go on from [step 3 above](#start).

Nobody else can sign in while only you can read the logs.

### Let others in

1. **Have the site email its codes.** Set `RESEND_API_KEY` to a key from [Resend](https://resend.com),
   and `ACCOUNTS_EMAIL_FROM` to a sender on a domain you verified there, such as
   `Inteligir <hello@example.com>`. Anyone can then sign up.
2. **Or only some people.** Set `ACCOUNTS_ONLY_FOR` to the addresses that may make an account, with
   commas between them.
3. **Say who you are.** You can read people's notes, so put your own name, contact and promises in
   `apps/web/src/lib/site-config.ts` and in the pages at `/privacy` and `/terms`.
4. **Limit what you spend.** You pay for everyone's [search by meaning](#search-by-meaning), which each
   person turns on for themselves, and each [topic page](#topic-pages) they write, and up to $5 a month of
   [workflows](#workflows). Set the project a
   [budget](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) for Vercel's AI
   Gateway.

Redeploy after changing a setting.

### Update it

Your copy doesn't update by itself. This replaces its files with the latest, so keep changes of your
own on a branch:

```sh
git fetch https://github.com/kyh/inteligir main
git read-tree -u --reset FETCH_HEAD
git commit -m "Update Inteligir" && git push
```

Vercel then deploys it and updates every database's tables.

## Work on it

You need [pnpm](https://pnpm.io/installation), at the version `packageManager` names in `package.json`. The local databases are files.

```sh
pnpm install && pnpm bootstrap --yes # writes .env and makes the local databases
pnpm dev:web                         # http://localhost:3000
```

Sign up with any email address: the code is in the terminal the site runs in. To try the plugin, run `pnpm -F @repo/obsidian build` and
copy the two files in `apps/obsidian/dist` to `.obsidian/plugins/inteligir` in a test vault.

- `apps/web`: the Next.js app, with the home page, the dashboard and every route (`pnpm dev:web`)
- `apps/extension`: the browser extension (`pnpm dev:extension`)
- `apps/obsidian`: the Obsidian plugin
- `packages`: the API contract and its implementation, the sync that runs on a device, the reader that turns a web page into Markdown, the database schema, and the shared UI

[`AGENTS.md`](./AGENTS.md) has the rest: the commands, how the code is laid out, and how to check a change. It is written for coding agents, and people can read it too.

[MIT](LICENSE). Not made by or connected to Obsidian.
