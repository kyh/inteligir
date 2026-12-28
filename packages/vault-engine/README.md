# `@repo/vault-engine`

Keeps a synced copy of one Obsidian vault on a disk, so Claude can read and edit it from the web or a
phone with every computer off. `@repo/service` starts it and is the only one that calls it; the page
is the site's `/vault`. Why it is built this way:
[ADR 0044](../../docs/adr/0044-a-server-of-our-own-keeps-an-obsidian-vault-for-claude.md).

## Turn it on

You need an Obsidian Sync subscription. Copy your vault's folder somewhere safe before you point this
at it. If your Sync plan allows a second vault, try one of made-up notes first.

1. **Tables.** The owner runs `pnpm db:push-remote`, which adds `vault` and `vault_save_key`.
2. **Switch.** Set `VAULT_ENABLED=true` on the Vercel project and redeploy. Its plan has to include
   Sandbox and Drives. Nothing else is needed: a deployment signs itself in to both.
3. **Obsidian.** Open `/vault` signed in, sign in to Obsidian there, and choose the vault. It
   downloads, read-only.
4. **Claude.** In Claude's settings, add a custom connector with the address the page shows, and
   allow it.
5. **Backup.** Make an empty private GitHub repository and a fine-grained token for it alone, with
   Contents: read and write, and put both on the page.
6. **Two-way.** When reading works, turn on two-way sync on the page.

## Good to know

- **Undo.** Ask Claude to list a note's versions and restore one, or to restore the whole vault.
  Obsidian's own version history works too. Files over 95 MB sync but have no history here.
- **The backup is readable.** It holds every note and attachment as it is, so a public repository is
  refused. A vault set up afresh takes up the history its backup holds.
- **Syncing paused.** The page says why, and what each way out does.
- **Never publish Obsidian's client.** Its licence doesn't allow it, so it is in no bundle or image
  here: the engine installs it on its own disk from npm.

## Save a page

`POST /v1/vault/save` with `Authorization: Bearer save_…`, a key made on the page, writes
`Bookmarks/<Title>.md`.

```json
{
  "url": "https://example.com/soil",
  "title": "Soil",
  "article": "The page as Markdown.",
  "description": "One line about it.",
  "savedAt": "2026-12-28T09:00:00Z",
  "tags": ["garden"]
}
```

Only `url` is required. It answers `201` with the note's path, `200` when that link is saved already,
`400` for a body it can't take, `401` for a wrong key, `413` when it is too large, `429` for too many
at once, and `503` while the vault takes no change (read-only, or not level with Obsidian), when it is
worth sending again later.

## Layout

```
src/main.ts            the entry: reads its variables, serves, stops on a signal
src/engine-server.ts   the port: who may call, waking on a call, resting without one
src/engine-router.ts   the contract's calls, on the vault
src/synced-vault.ts    every change in turn: is it allowed, make it, record it, back it up
src/vault/             the vault's files: safe paths, edits, search
src/history/           the git repository of versions, and its backup
src/sync/              Obsidian's client: installing, running and watching it, and checking for missing files
src/save/              a saved page as a note
src/test-support/      a stand-in for Obsidian's client
client/                the lockfile Obsidian's client is installed from
```

`packages/service/src/vault/` starts it: `vercel-vault-host.ts` in a Sandbox, `local-vault-host.ts` as
a process.

## On this machine

The suites use the stand-in, so nothing reaches Obsidian. So does the page, with these in `.env`:

```sh
VAULT_ENABLED=true
VAULT_CLIENT_COMMAND=/path/to/inteligir/packages/vault-engine/src/test-support/fake-ob.fixture.ts
```

Any email signs in with the password `right password`. `pnpm e2e vault-set-up` drives it. Leave
`VAULT_CLIENT_COMMAND` out and the engine installs Obsidian's own client and signs in for real.
