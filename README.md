# Inteligir

> Let Claude, or any other agent, work in your Obsidian vault from anywhere.

Inteligir is a small server you deploy to your own Vercel account. It keeps a synced copy of one
Obsidian vault, so an agent in the cloud can search, read and edit your notes while your computer is
off. Web pages can be saved into the vault too.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir&root-directory=apps%2Fweb&project-name=inteligir&repository-name=inteligir&env=OWNER_PASSWORD&envDescription=The%20password%20you%27ll%20sign%20in%20with.%2012%20characters%20or%20more.&envLink=https%3A%2F%2Fgithub.com%2Fkyh%2Finteligir%23set-it-up&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%2C%22protocol%22%3A%22storage%22%7D%5D)

- **Any agent.** Claude on the web and your phone, or anything else that speaks MCP. An agent signs
  in through your browser, or uses a key when it can't.
- **Your devices get the changes.** Obsidian's own sync client does the syncing.
- **Careful with your notes.** It starts read-only. An edit is refused when the note changed since
  the agent read it, and a copy with files missing is never synced back.
- **Bookmarks.** Save a page from your browser, your phone or an agent. Its text and images become a
  note in `Bookmarks`.

## Set it up

You need [Obsidian Sync](https://obsidian.md/sync) and a [Vercel](https://vercel.com) account. The
free Hobby plan is enough to start.

1. **Copy your vault's folder somewhere safe.** Obsidian's sync client is in beta.
2. **Deploy** with the button. Vercel copies this repository to your GitHub, makes a Postgres database
   and asks for one thing: `OWNER_PASSWORD`, the password you'll sign in with, 12 characters or more.
3. **Open your site and sign in.** Then sign in to Obsidian on the page and choose the vault.
4. **Connect Claude.** In Claude, open Settings › Connectors, add a custom connector and paste the
   address the page shows.
5. **Turn on two-way sync** on the page once reading works. Until then agents only read.

### Other agents

An agent that can sign in through a browser takes the same address as a remote MCP server. For one
that can't, make a key on the page and send it as `Authorization: Bearer vault_…`. That key can read
and change the whole vault, so treat it like a password.

## Save pages

A saved page is a note in `Bookmarks`, with its images beside it, shrunk so a small Sync plan lasts.
Saving a link twice keeps the first note. A page your server can't read, such as one behind a
sign-in, is saved as its link, and saving it again from your browser fills it in.

- **In Chrome, Edge, Brave or Arc**, the extension saves the page you're on as you see it, signed in
  or not. It isn't in a store yet, so build it: `pnpm install`, then
  `pnpm --filter @repo/extension build`. On `chrome://extensions`, turn on Developer mode, press Load
  unpacked and pick `apps/extension/.output/chrome-mv3`. Give it your site's address and a save key.
- **On Android**, open your site in Chrome and choose Add to Home screen, then Install. The site is
  then in every app's Share menu.
- **An agent** has a tool for it: ask it to save a link.
- **Anything else** can send a page with a save key, which adds pages and nothing else:

```sh
curl https://your-site.vercel.app/v1/vault/save \
  -H 'authorization: Bearer save_…' -H 'content-type: application/json' \
  -d '{"url": "https://example.com/soil", "tags": ["garden"]}'
```

Your server reads the page at `url`. To send the page yourself, add `html`, or `article` as Markdown.
`title`, `description` and `savedAt` are taken too. `201` is a new note and `200` a
page saved already. `503` means the vault takes no changes just now, so send it again later.

## Good to know

- **Undo is Obsidian's.** Its [version history](https://obsidian.md/help/sync/version-history) keeps
  old versions and deleted files, for a month on Sync Standard and a year on Plus.
- **Your server can read the vault**, even if it's end-to-end encrypted in Obsidian. The copy and
  Obsidian's sign-in token are on a disk in your Vercel account. Removing the vault on the page
  deletes both.
- **When syncing pauses**, the page says why. More than 20 deletions arriving in an hour pause it.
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

```sh
pnpm install && pnpm bootstrap   # .env and a local Postgres, no Docker
pnpm dev                         # http://localhost:5174, password in .env
```

[AGENTS.md](AGENTS.md) has the map, the checks and the rules.

[MIT](LICENSE). Not made by or connected to Obsidian.
