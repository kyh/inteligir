# CONTEXT.md — the domain glossary

What the words mean. The decision records (`docs/adr/`) say **why a choice was
made**; this records **what a term
names**, where it lives, and the neighbouring concept it gets confused with.

Every entry points at the module that OWNS the concept, whose header is the
detail; an entry states a rule, never a constant or how the code does it, and
one that cannot be checked against code does not belong here.

---

## The workspace in the cloud

One workspace per account, in Postgres, the devices that read it online,
and the agents that reach it.

**workspace** — everything one account holds, in the cloud: its rows in
Postgres, every table keyed by the account (`packages/db/src/workspace-schema.ts`),
written only in a transaction holding the account's `workspace_state` row
(`packages/service/src/workspace/workspace-store.ts`) and reached only from a
verified **principal**. It holds the files' fields and bodies, their parents,
links, **jobs** and change sets; every `/v1` workspace call, **connector** call
and **built-in agent** tool reaches it, and the agent's **threads** sit beside
it (`packages/db/src/agent-schema.ts`). The **file store** holds the bytes it
names by hash, and Better Auth's tables the accounts. A client's suites drive
the fake workspace (`@repo/contract/test-support/fake-workspace.test-utils`) in its place. Not what
a device shows: a device keeps at most a cache of what it last read.

**door** — which device a `/v1` request says it came from, read before its
**session** from a mark no other page can forge: a page of the site's own (a
tab or the Mac app's window), the iPhone, or the browser extension
(`packages/service/src/rpc/admit.ts`); the connector is an assistant's door
alone (`packages/service/src/mcp/connector-server.ts`). Not a route: `/v1/rpc`
and `/v1/blobs/<sha>` admit through every door.

**principal** — who a workspace call is by, as the cloud verified it at its
**door**: the account and the actor its writes are by (a **session**, a
**connected assistant** under one grant, the only actor with scopes, or the
**built-in agent** in one **turn**), an argument no request can name
(`packages/service/src/workspace/workspace-principal.ts`); the rate limits key
on it. Not a credential: the workspace never sees one.

**change set** — the unit of undo: what one **turn** of the **built-in agent**
changed, each file it touched kept as the ops that take its fields' changes
back, or as the turn last left one it made, with its body as it stood before the
turn, keyed by the turn and sealed as the turn ends. No other writer keeps one:
a person's, a connected assistant's, an import's, a **sweep**'s and a page's
reading land with nothing to undo. The workspace keeps each for the undo window
(`packages/service/src/workspace/workspace-prunes.ts`), and a set holds only
what is left to take back: an entry goes as an **Undo** settles it.
Not a version: an undo writes forward and keeps no set of its own.

**block** — one top-level element of a note's body, named by its id and its
**section**. The agent edits a body by passage, made on the body as
it stands and laid onto the **shared body** so a device merges it (`packages/service/src/body/edit-body.ts`).
A list item is a block, since lists are flat indent lists. Not a Plate node at
any depth: a block's children are inside it
(`packages/editor/src/headless/body/element-block.ts`).

**section** — which part of a file a **block** belongs to: `note`, what the
person wrote, or `article`, the page's readable text a **fill** wrote. A fill
and Refresh replace only `article` blocks, so reading a page again never
touches the person's writing (`packages/service/src/workspace/article-body.ts`),
and an agent's edit writes only `note` blocks. Not a heading's stretch of a
note, and not a folder.

**shared body** — a note's body as a Yjs document, the one copy every device
and the server merge into without asking: a device keeps it in IndexedDB and
sends what the server lacks through `files.syncBody`
(`packages/editor/src/file/note-doc.ts`, `packages/service/src/body/sync-body.ts`).
The server keeps it in `file_body.doc` beside the **blocks**, which stay what
every server reader sees; a write from elsewhere lays its blocks onto the
document. Not a history: the older versions a
note can go back to are rows of `file_version`
(`packages/service/src/workspace/workspace-versions.ts`).

**head** — the sequence an account's workspace last took: every write takes the
next and stamps each row it touches with it, so the rows past a head are what
moved since (`packages/db/src/workspace-schema.ts`).

**what moved** — `workspace.changes`' answer to a device holding a **head**: the
workspace's head now, and which files moved past the one sent and at which
sequence, whether the **tree** moved (a folder or note),
and which threads, a long list saying "all"
(`packages/service/src/workspace/workspace-changes.ts`). A device asks the moment
a **change notice** says the workspace moved, every minute besides while in
front, and at once on focus and reconnect, its first ask learning the head alone
(`@repo/client/workspace-changes`), and asks again for what it shows
of those (`@repo/client/workspace-cache`). A hint, never the state: an answer
carries no row, so one missed loses nothing.

**change notice** — a message over Supabase Realtime, sent after a write commits,
naming only the workspace's new **head**, so a device asks **what moved**; it
carries no row. A device learns its channel from `workspace.live`, a name keyed by
the auth secret, and asks again whenever it rejoins in case notices went by
(`packages/service/src/live/live-notices.ts`, `@repo/client/live-notices`). Unset
Realtime keys leave devices on the minute's ask.

**kept write** — a change asked for while offline (a move, a rename, a delete, a
property, a new note or folder): TanStack Query pauses it and the device keeps it
through a reload or relaunch, then sends it once back online
(`packages/client/src/offline-writes.ts`, kept by `apps/web/src/workspace/cloud/kept-writes.ts`
and the iPhone's cache persister).

**waiting save** — a save a device keeps before its first call and sends until
the cloud answers it, through a relaunch too. One queue
(`packages/client/src/waiting-saves.ts`) under the iPhone's **share outbox**
(`apps/mobile/src/files/share-outbox.ts`) and the browser extension's **save
queue** (`apps/extension/src/background/save-queue.ts`). One the workspace
refuses is parked with the workspace's words, for Try again or Let it go. Not a
queue of edits: typing in a note is its **shared body**, and a photo and a
delete each need a connection.

**connector** — the workspace as a remote MCP server: `/mcp`
(`packages/service/src/mcp/connector-server.ts`), the workspace's procedures
tagged as tools (`packages/service/src/workspace/workspace-tools.ts`), behind
Better Auth's OAuth provider with a read-and-change scope, `workspace`, and a
read-only one, `workspace:read` (`packages/service/src/auth/oauth-auth.ts`).
Every **connected assistant** calls it, and `/v1` serves the same procedures.
Connector is Claude's word for it and the product's, which never says MCP.

**connected assistant** — the person's own Claude or ChatGPT, signed in to the
**connector** by OAuth, allowed on the consent page `/connect/authorize`
(`apps/web/src/app/(auth)/connect/authorize/`); its model runs on its own
plan, never ours. Each one is a grant, a consent on the account, which
Settings › Account's Connected assistants lists and disconnects
(`packages/service/src/auth/connected-assistants.ts`).
Not the **built-in agent**, though both call the same tools, and it reads as
a guide the spec the agent's prompt holds.

**built-in agent** — the app's own agent: eve's, in `apps/web/agent`, served
by the deployment under `/eve/v1`, on Claude through AI Gateway, on our bill
within the account's daily allowance. It changes the workspace only by the
procedures tagged as the **connector**'s tools
(`packages/service/src/eve/agent-tools.ts`); it has no shell or files, it
searches the web and reads public pages, and it deletes or saves a link when
asked, asking nothing more. The person meets it in the panel's
Agent tab and switches it in Settings › Account
(`apps/web/src/workspace/agent/agent-panel.tsx`); "The agent has used today's
allowance" is its `AGENT_BUDGET` refusal, and "at capacity for today" its
`SERVICE_UNAVAILABLE` with reason `capacity` once every account's day is spent. Not a **connected
assistant**.

**turn** — one message to the **built-in agent** and the work it does until
Claude ends it, the person stops it or a limit does, a row of `agent_turn`
numbered in its **thread**, which the hooks write as eve starts it. Its
**answer** is what the person reads of it: the reply, its progress notes and its
calls, under which "Undo this turn" reverts its one **change set**. A message
sent while its thread's turn runs joins that turn
(`packages/service/src/eve/eve-agent.ts`). Not a connected assistant's call,
which is no turn.

**allowance** — what the **built-in agent** may spend for an account in a UTC
day, two **turns** and 50 cents of model calls, beside every account's $5
together and a turn's 20 model calls, counted from the account's ledger,
`agent_usage`, which deleting a **thread** leaves as it is
(`packages/service/src/agent/agent-limits.ts`). A turn past it ends `allowance`,
`budget` or `steps`.

**thread** — a conversation with the **built-in agent**, the account's, so
every device shows it: a row of `agent_thread` over one eve session at a time,
and its events as rows of `agent_thread_event`
(`packages/service/src/agent/agent-sessions.ts`), which a device follows as one
stream, the reply drawn as it is written (`packages/service/src/agent/relay.ts`).
Deleting one hides it and drops what it said at once, ends its eve session
after, and keeps its id a week for the devices yet to ask. The panel calls it
a conversation.

## The workspace

**attachment** — a file another file owns, by its `ownerId`: a saved page's
copy, a clip's article. It sits in no folder, never lists on its own (not in a
listing, the tree, Deleted or search), and deletes, restores, purges and
exports with its owner, into a folder named after it (`Trip plan/`). One
level deep: no folder owns one and no attachment owns another
(`attachmentRefusal`, `@repo/contract/workspace/workspace-rules`).

**folder note** — a folder's own body: a folder is a file, so it holds blocks
like a note, opened from the folder's menu or its header. Export writes it
inside the folder under the folder's name (`Trips/Trips.md`).

**file** — one card the workspace lists, whatever its kind: a row of fields
and a body of Plate **blocks** (`@repo/contract/workspace/workspace-file`). A link, a video, an image,
a PDF and a note the person wrote are each one, and "file" is the only word for
them: a page is a web page, and a bookmark Raindrop's. The workspace's listing
runs in SQL (`packages/service/src/workspace/workspace-listing.ts`), held by the
parity suite to the same rules written plainly
(`@repo/contract/test-support/workspace-index.test-utils`), and answers a screen's pages, the rail's counts, the titles a link shows and an
agent's lists. Not a doc or a file on disk.

**kind** — what a file is: `md`, `url`, `html` (a saved web page, shown
sandboxed), `video`, `audio`, `image`, `pdf`, `file` or `folder` (`FILE_KINDS` in `@repo/contract/files/file-kind`). A saved file's is
its type's, a saved url's `kindForUrl`'s, and an imported markdown file's its
`kind:` key where its address or the file it holds proves it (`kindHolds`), a
missing, unknown or unproven one a note. `url`, `video` and `audio` are the
url kinds, the only ones a **fill** reads.

**note** — a file of kind `md`, what a person writes (New note, the Notes
chip). A saved page, a picture or a PDF is a file, never a note.

**property** — a named, typed value a file holds, drawn in Info and as a
view's columns by `@repo/views`, each edit one property op
(`packages/views/src/properties/property-op.ts`). Not an imported file's
frontmatter, which an import reads into the file's fields once
(`packages/editor/src/headless/codec/file-fields.ts`): a file has no frontmatter of
its own.

**view** — a saved look at files (`@repo/contract/workspace/views`): a folder's tab, or a
**smart folder** over every file, with a layout (table, board, list, gallery, calendar,
timeline, chart), a filter of rules, sorts, a grouping and columns. `runView` computes it on the
device over the rows `views.rows` sends.

**property definition** — a property name's type and options, one per name
across the workspace, held in `workspace_state.properties`
(`@repo/contract/workspace/properties`). A write types each value by its
name's definition (`typeProperties`): a name nothing defines yet is defined by
its first value, a select's new option joins the definition, and a value of
another type is refused. Saving or deleting a definition rewrites the value on
every file that holds it.

**dialect** — the markdown the workspace reads and writes: stock CommonMark and
GFM with directives, file links, pills, alerts and **fence blocks**
(`packages/editor/src/headless/markdown/md-rules.ts`). One spec teaches it
(`packages/service/src/agent/prompt/`): the built-in agent's prompt holds it,
and a **connected assistant** reads it as the **connector**'s guide. The
**codec** is the headless converter between a file and its dialect
(`packages/editor/src/headless/codec/`), which an import, an export, the page reader
and the agent's reads and edits run. Not the editor: the editor edits
**blocks**, never markdown.

**node set** — the one vocabulary of what a body may hold, checked on every
write (`@repo/contract/workspace/workspace-nodes`). Not the editor's kits, which
draw it.

**fence blocks** — the three rich blocks the **dialect** writes as a fenced
code block named `inteligir-chart`, `inteligir-canvas` or `inteligir-html`
(`@repo/editor/headless/fence-langs`). Not a code block, whose
fence names a programming language.

**file link** — a link from one file to another: Plate's mention, its key the
file's id, in markdown `[Title](mention:<id>)`
(`@repo/editor/headless/markdown/md-rules`). It shows the title its file goes
by now, so no rename breaks it. Not a web
link, and not `[[Title]]`, which only an import and the agent's text read, as
a file link to the one file so titled or as the text it is
(`@repo/editor/headless/markdown/remark-wiki-import`).

**parent** — the folder a file is in, by its `parentId`: never the file itself
or a folder under it (`parentRefusal`, `@repo/contract/workspace/workspace-rules`).
A parent that is deleted or gone leaves its children at the root. A folder
shows in the rail's tree, never as a card in a live listing. Deleting one
deletes everything in it, and restoring or purging it takes along what went to
Deleted with it (`withContents`). Not a section.

**tree** — the workspace's folders and notes by their live parents
(`@repo/contract/workspace/folder-tree`): `listing.scopes` answers its folders
with what each holds, and `listing.children` the notes right under a parent,
read as the rail opens one. A `parent` scope lists everything filed anywhere
under that folder.

**sweep** — a verb over every file a scope lists but those left out: what ⌘A
then Move, Pin, Delete or Restore asks once the grid read only part of the
scope, and what "Empty Deleted…" asks (`workspace.files.sweep`). The workspace
takes the files the scope lists as it is asked and changes them all in that one
call (`packages/service/src/workspace/workspace-sweeps.ts`). Not a bulk change, which
names its files by id, a hundred a call.

**job** — work a workspace write asked for, run once it commits: a row of the
job table, one per subject, which a drain leases and runs
(`packages/service/src/workspace/job-queue.ts`), after the response of the write
that asked it and by the cron every minute. A **fill**, an **autofill**, reading a
file's text, its meaning, and a blob's release from the **file store** are jobs. Not a cron: the crons drain
jobs and keep house.

**filing rules** — what the person wrote for the agent about their workspace,
written only from Settings › Account
(`packages/service/src/agent/agent-preference.ts`). Every turn is sent under
them, after the agent's prompt (`apps/web/agent/instructions/filing-rules.ts`),
a change taken up at the next turn, and the extension's folder suggestion
reads them. An import reads an `AGENTS.md` as a note, never
as filing rules. Not the repo's `AGENTS.md`.

**autofill** — a text, select or multi-select property that fills itself: its
definition carries a prompt (and maybe a folder), and an `autofill` **job**
asked 20 s after a file is made or its text changes writes a value where the
file has none, from a model reading the file. Summaries and topics are these
(`packages/service/src/autofill/`).

**fill** — the cloud's reading of a link the workspace holds unread (a save, a
**Refresh**, an import's): the write asks a `fill` **job**, whose run reads the
page with `@repo/page-reader` and lands only its `article` blocks and the
fields a fill owns; it calls no model and never writes the url
(`packages/service/src/fill/`). A page the extension read is saved read and
never filled (`@repo/contract/files/link-fill`).

**Refresh** — Read the page again: a fill asked for a file already read, which
replaces only its `article` **section**.

**reading** — whether a saved page has been read into its file: none (a note,
a file), pending, read, or failed with why, the file's one `reading` field,
which every writer moves by one function
(`@repo/contract/workspace/file-reading`). Not the **fill**: the fill is one
reader that moves it, the extension's read and an import others.

**cover** — a file's picture: the hash of a file the workspace keeps in the
**file store**,
which a fill sets from the page it read and an import reads from
`assets/covers/`. Not an image file: a cover is part of its file, never a card
of its own.

**file store** — where a file's bytes live, at `files/<account>/<sha>/<nonce>`:
Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set, a folder (`FILE_STORE_DIR`)
otherwise (`packages/service/src/blobs/blob-store-of.ts`). A device sends the
bytes straight to it between `workspace.blobs.reserve` and `settle`, and an
object no settle kept expires a day on. Not the workspace's record of a file:
the `file` row names the one object kept for its sha.

**url key** — the one key two spellings of one link share
(`urlKey` in `@repo/contract/files/file-url`): a save of a url whose key a live
file holds answers that file. Not what a file's url holds: that is
`cleanUrl`'s, and the key is a derived row, never a field.

## The words the user sees

The product speaks the person's words (`AGENTS.md` § Hard rules), so
each word below stands for a concept with another name in code; reading a
report or a screenshot means translating back.

**workspace tab** — the workspace as the person sees it at `/workspace`, in a
browser tab or the Mac app's window: every file one card in one grid, read
from the **workspace** through `/v1`, a query per screen that **what
moved** reads again (`apps/web/src/workspace/`). "Workspace" in the product is
the whole of it, the tab's home.

**Needs a connection** — what a screen says of something only the cloud
answers while the device is offline: the open file reads but takes no edit
(`packages/editor/src/file/file-editor.tsx`), and in the workspace tab a call
waits rather than fails (`apps/web/src/workspace/cloud/needs-connection.tsx`);
the iPhone says it of a save, a photo, a delete and a message or a Stop to the
agent, and keeps only a **waiting save**. Never said of a note already open:
typing offline is kept on the device and saves once back.

**Undo** — "Undo this turn" under an **answer** and "Undo this conversation"
under a conversation, which name a thread and its **turns** and take back what
their **change sets** still hold, while the undo window lasts; a turn with
nothing left offers none, and one pressed twice finds nothing left to undo.
A file goes back whole, its fields and its note together, or not at all: one
edited since, in a field the turn wrote or anywhere in its note, is kept as it
is and named, and so is one a rule held back. Not the editor's ⌘Z, which takes
back only this device's typing.

**Deleted** — the rail's row: the files deleted, each restorable, and "Empty
Deleted…", which removes them for good.

**Sign in to Inteligir** — the browser extension's sign-in, which is the
browser's own: it reads that browser's **session** cookie for the site and
sends its signed value as each save's bearer, so signing out of the site signs
it out too (`apps/extension/src/background/sign-in.ts`). The extension adds no
row to **Devices**.

**session** — one device's sign-in, Better Auth's own row: a browser tab or
the Mac app's window holds its cookie, the iPhone keeps it in the Keychain,
and the browser extension rides its browser's. It slides with each use, an
account holds a capped number, a sign-in past the cap ending the one used
longest ago (`packages/service/src/auth/auth.ts`). A session starts from a
**sign-in code**, six digits mailed to the account's address; there is no
password. Not a credential of our own: there is
none.

**Account**, **Devices** and **Connected assistants** — Settings › Account: the
account, its **sessions** listed by the device each names, This device marked,
and the **connected assistants**
(`apps/web/src/workspace/settings/account-section.tsx`). Every other device can
be signed out from there and every assistant disconnected; this device leaves
by Sign out.

## Words of the repo

**vault** — Obsidian's word for its folder of notes, which an import reads
from a zip; no product surface says it
(`tools/repo-guards/src/product-words.test.ts`).
