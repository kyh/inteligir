# `@repo/vault`

A server that keeps a synced copy of one Obsidian vault, so Claude can read and edit it from the web
or a phone with every computer of yours off. It runs in one container with a disk. Why it is built
this way: [ADR 0044](../../docs/adr/0044-a-server-of-our-own-keeps-an-obsidian-vault-for-claude.md).

## Set it up

You need an Obsidian Sync subscription. Try it on a vault of made-up notes first, and copy your real
vault's folder somewhere safe before you point the server at it.

1. **Host.** On Railway, make a service from this repository, with its root directory left at the
   repository's root. Give it a volume at `/data`, a public domain, the health check path `/health`
   and one replica. Set these variables:

   | Variable                              | Value                                                                     |
   | ------------------------------------- | ------------------------------------------------------------------------- |
   | `RAILWAY_DOCKERFILE_PATH`             | `apps/vault/Dockerfile`                                                   |
   | `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` | `30`, the time it gets to stop the sync client and record the last change |
   | `SETUP_CODE`                          | 16 or more random characters, such as `openssl rand -hex 16` prints       |
   | `BACKUP_REPO`                         | `https://github.com/you/vault-history.git`, an empty private repository   |
   | `BACKUP_TOKEN`                        | a fine-grained GitHub token for that repository alone, Contents: write    |

2. **Passkey.** Open the domain, choose _Use a setup code_, and make a passkey.
3. **Obsidian.** Sign in on that page and pick the vault. It downloads, read-only.
4. **Claude.** In Claude's settings, add a custom connector with the address the page shows, and
   allow it with your passkey.
5. **Two-way.** When reading works, turn on two-way sync on the page.

Any host that runs a container with a disk will do. Set `APP_URL` to its public `https` address, and
have its proxy overwrite the `x-real-ip` header, which sign-in's rate limits count by.

## Good to know

- **Undo.** Ask Claude to list a note's versions and restore one, or to restore the whole vault.
  Obsidian's own version history works too. Files over 95 MB sync but have no history here.
- **The backup is readable.** It holds every note and attachment as it is, so the server refuses a
  repository that is public. A server with an empty disk takes up the backup's history.
- **Syncing paused.** The page says why, and what each way out does.
- **Lost passkey.** Set a new `SETUP_CODE` and restart. It registers one more passkey.
- **New domain.** Passkeys belong to a domain, so a new one needs a new `SETUP_CODE`, and Claude
  connected again.
- **Never publish the image.** Obsidian's client is inside, and its licence doesn't allow it.

## Save a page

`POST /save` with `Authorization: Bearer save_…`, a key made on the page, writes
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
`400` for a body it can't take, `401` for a wrong key, `413` over 5 MB, and `503` while the vault
takes no change (read-only, or not level with Obsidian), when it is worth sending again later.

## Layout

```
src/main.ts           the entry: opens the disk, starts syncing, serves
src/app.ts            the routes and who may use each
src/env.ts            the variables, and what each is for
src/vault-server.ts   every change in turn: is it allowed, make it, record it, back it up
src/vault/            the vault's files: safe paths, edits, search
src/history/          the git repository of versions, and its backup
src/sync/             Obsidian's client: running it, watching it, and checking for missing files
src/auth/             the owner's passkey, and the assistants they let in
src/mcp/              Claude's tools
src/save/             the endpoint pages are saved through
src/web/, src/page/   the owner's pages, and the script they run
src/test-support/     a stand-in for Obsidian's client, and a software passkey
```

The suites and `pnpm --filter @repo/vault test` use the stand-in, so nothing reaches Obsidian. To run
the server on this machine, against Obsidian itself:

```sh
SETUP_CODE=any-sixteen-characters pnpm --filter @repo/vault start   # http://localhost:8080, files in .data
docker build -f apps/vault/Dockerfile .                             # the image, from the root
```
