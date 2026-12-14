# Decisions: the library tab

The library tab at `/library`: the account's library read and written online, the rail, the grid,
the open item, the panel, the palette, Settings and the tab's own preferences.

## Shape

The tab is the site's `/library` page, `/library/settings` the same page with Settings over it,
its code this folder. `src/app/(library)/library/layout.tsx` renders each document per request, for
its nonce, and mounts `library-root.tsx`, the tab drawn only in the browser; the pages draw nothing.
`library-tab.ts` opens the tab once a document (the session, the wire, what asks what moved, the
shell's store and the QueryClient), and `library-layout.tsx` draws it. `cloud/` is the `/v1`
client, the queries and the writes; `workspace.tsx` lays out the rail, the grid or the
open item, the panel and the palette, `workspace-store.ts` holds what they share,
`library-address.ts` spells where the tab is and `library-history.ts` moves it; `library/` the
grid, its verbs and the commands every screen presses; `item/` the open item; `panel/` Info;
`agent/` the agent's conversations; `palette/` ⌘P; `sidebar/` the rail; `settings/` Settings;
`import/` an import's reading; `export/` an export's writing; `styles/` the sheet only this route
links; `shell/desktop-bridge.ts` the Mac app's update.

## The tab over the cell

- **The tab is the account's library, read and written online.** Every screen reads the cell
  through `/v1`, a listing a batch at a time, and keeps nothing on the device, since a replica is a
  second copy to keep right for a tab that cannot edit offline.
  `apps/web/src/library/library-tab.ts`.
- **The query client is the tab's, and its keys are oRPC's.** One `QueryClient` opens with the
  tab, so every screen shares one cache, and an answer of what moved reaches a family by oRPC's
  key, never one of ours.
  The tab creates its reads, writes and editor host once. The provider subscribes to library
  changes and editor titles while mounted and releases both subscriptions together.
  `apps/web/src/library/library-tab.ts`.
- **A write is mutation options beside the reads, and says how it went once.** Its refusal and its
  success are said by the write's options or by the flow that awaits it, never by a callback handed
  to `mutate`, since TanStack drops that with the screen that asked. A write over what a listing or
  the scopes show (items, folders, tags, views, a sweep) shares one mutation scope.
  The tab refreshes the combined set of affected queries when that queue empties.
  Refreshing sooner can hide another pending edit. `apps/web/src/library/cloud/library-writes.ts`.
- **A write refreshes the reads it moves by each procedure's key, never the agent router's.**
  `orpc.library.agent.key()` also names the open conversation's stream, a query that answers only
  as its stream ends, so a write awaiting that invalidation stays pending for as long as a turn
  runs. `apps/web/src/library/settings/account-section.tsx`.
- **A cell call pauses offline and says so.** Every query and write of the tab's client runs with
  `networkMode: "online"`, so offline it waits under `NEEDS_CONNECTION`, the one sentence every
  device says, and a read's standing is one value, `cellStanding`, whose answer says when it is
  lent, kept from the read before while its own is asked, and a lent answer whose own read waits
  offline needs a connection like any other; an import or export starts only online, and a drop
  ends it. `apps/web/src/library/cloud/needs-connection.tsx`.
- **The library is its own chunks and sheet, and catches up as its connection returns.** A site page
  loads none of it, since the tab is the root's `next/dynamic` import and the site's stylesheet is
  its groups' own; what moved is asked the moment the browser is back online or in front.
  `apps/web/src/library/library-root.tsx`.
- **Only the current worker can update a transfer.** A stopped worker can still report a result
  after a restart. The tab checks the worker before handling a message and again after callbacks
  that can stop the transfer. `apps/web/src/library/transfer.ts`.
- **An import is read in the tab, on a module worker, and the cell only lands it.** The worker
  unzips and plans, then asks how each note stands and lands a batch at a time, each id taken from
  the file, so closing the tab stops it, which the browser asks about while it runs, and choosing
  the file again carries on; read in the cloud, a zip waits in the file store as a second copy and
  each job reads a page of it. A reader moves the run only through `ImportProgress` (uploading,
  planned, counted, landed), which holds the counts and tells the tab, so no reader can count
  without telling. `apps/web/src/library/import/import-run.ts`.
- **An import source is an id in `IMPORT_SOURCES`, its pick, and an `ImportReader` in `READERS`;
  a bookmark file is only a parse into `BookmarkRow`s for `bookmarkReader`.** The id's records fail
  to compile until the button and the reader are there, and a second bookmark format would
  otherwise copy the plan, its duplicates and its batches. `apps/web/src/library/import/import-sources.ts`.
- **An export that comes as a zip is read through `exportFiles`, the entries a format wants or
  the one file chosen, and its notes ride `bookmarkReader` as `NoteRow`s under an id hashed from
  their key.** A person picks the zip or the one file inside it alike, and a note with no address
  has nothing else to dedupe it by when chosen again. `apps/web/src/library/import/export-files.ts`.
- **An export is written in the tab, on a module worker, as the zip an import reads.** It lists
  every live item, reads each whole a few ahead and writes it by the codec with the files it holds
  from `/v1/blobs`, so Stop or closing the tab, which the browser asks about, leaves no zip; written
  in the cloud, a zip would wait in the file store as a second copy, past what a function runs for.
  `apps/web/src/library/export/export-writing.ts`.
- **An export streams where the browser can, and its cap is the library's.** Chromium's save
  picker hands the worker a file to stream into; WebKit, the Mac app's window among it, and Firefox
  have none, so there the zip comes back as one blob in memory and downloads as a file item's
  Download does, at most about the library's own 1 GiB, since a cap of the export's own would
  refuse a library its storage took. `apps/web/src/library/export/export-run.ts`.
- **The tab learns what moved by asking `library.changes` on a beat, and reads that again.** An
  answer names what moved and never carries it, and the tab learns the head before its first read,
  so every write after that read is one a later answer names.
  `apps/web/src/library/library-tab.ts`.
- **The tab asks before it loses the open item's edit.** Every move off the item asks the leave
  gate before it pushes, Back or Forward steps back to the item's entry by the index each entry
  carries, one `leaveAfter` step, and on Leave anyway steps again, so the stack stays as the browser
  had it, and the tab's close asks the browser's own prompt, since the item rides the URL; a leave waits for
  the note to say it stored every edit, and only typing it couldn't save asks, and on a close only
  typing no save sent as the page goes carries (`OpenNote.unloadLoses`).
  `apps/web/src/library/item/leave-item.ts`.
- **A session's end is answered however the tab meets it.** A call's refusal, an upload's, which
  is the same error, and a keeper reading the session on a timer end it one way, to the site's
  sign-in, since an idle tab makes no call. `apps/web/src/library/cloud/v1.ts`.
- **A tab's session is one value.** Live, ended with why, or left, moved by `tabAfter`: the first
  end wins, since two hand-rolled leaves go twice. `apps/web/src/library/library-tab.ts`.

## Surfaces

- **Window-level hosts mount in the library's layout.** The confirm and ask hosts, the toaster, the
  tooltip provider, the theme and the notices sit above every library route, since a host one route
  mounts leaves another's `confirm()` parked. `apps/web/src/library/library-layout.tsx`.
- **A press is a command, made once and read by context.** Each asks or confirms first where it
  must, runs its verb and goes where it leads, one function a menu row, a chord and ⌘P call alike,
  since a verb handed down is a bag of props per screen, tested only by drawing the whole page.
  `apps/web/src/library/library/library-commands.ts`.
- **A command asks through one host, and one ask stands at a time.** A name, a folder and a tag
  change each answer a promise as `confirm()` does, the form mounted with its ask, since a dialog
  state per verb lets two stand at once and a draft outlive the ask it was typed for.
  `apps/web/src/library/library/ask.ts`.
- **The rail chooses the library's scope.** Inbox, Library, Folders, Tags and Deleted, each row a link to
  a scope and all but Deleted with the cell's count, a plain click moving the tab and any other the
  browser's, and a waiting call is the layout's one notice, since an online tab has nothing queued
  to report. Folders lists the scopes' containers, folders and lists both, each a scope of its own.
  Its counts, views, folders and tags are one read of the scopes, drawn only from its answer;
  unread, the rail says how that read stands, since a zero count and "No tags yet" would call a
  library it could not read empty. `apps/web/src/library/sidebar/rail.tsx`.
- **Folders is the library's tree: folders open with their lists and notes, the root's notes after
  the root's containers, and a note opens in place.** Containers come from the scopes and a note's
  rows from `listing.children` read only as its parent opens, so the sidebar holds no library-wide
  list of notes; folders start open and a note starts closed, each remembered per device in
  `windowLayout` (`railClosed`, `railOpenNotes`), and a list is a leaf since its view shows what it
  holds. `apps/web/src/library/sidebar/library-tree.tsx`.
- **A folder or list is an item, so its writes are item writes.** Creating one is `items.create`
  with its kind, renaming and moving it `items.organize`, deleting it `items.delete`, which takes
  the folders and lists under it too; the tab lays each over the scopes until the cell answers,
  since a write of folders of their own would keep a second shape of the tree.
  `apps/web/src/library/cloud/library-writes.ts`.
- **A library scope has one spelling, `@repo/contract/library-scope`.** The address, a listing's
  page on the wire and a view context read one set of zod arms, a folder or list by its id, since a scope
  per surface drifts and a folder by path breaks every link to it on a rename.
  `packages/contract/src/library-scope.ts`.
- **There is one search surface, and it is ⌘P.** One field over the cell's full-text index, ranked
  as the cell ranks it for every device, and ⌘F searches the open item, since an index of the tab's
  own is a second copy of the library. `apps/web/src/library/palette/command-palette.tsx`.
- **The panel starts closed, is flat-tabbed, and is dragged like the rail.** Info and the Agent,
  its width kept through the rail's own resize handle, so there is no second resize mechanism.
  `apps/web/src/library/panel/panel.tsx`.
- **What the shell holds beside its address is one store the tab makes.** The panel's tab, ⌘P's words
  (none while it is closed, so Settings and the agent put it away whole), the agent's composer and
  the open note, which the leave gate, Undo and the agent's holds read, ride the page's library,
  since state in the workspace's hooks reaches a screen only as a prop handed down. `apps/web/src/library/workspace-store.ts`.
- **The panel opens through its sidebar's own handle.** A reveal and a toggle ask the provider,
  which holds the window's pref above 768px and a sheet's open below it, since a write of the pref
  alone opens nothing in a narrow window; the rail's sheet is dismissed through the same handle once
  the tab moves or Settings covers it, since a row chosen in a narrow window should show what it
  chose. `apps/web/src/library/workspace-store.ts`, `apps/web/src/library/workspace.tsx`.
- **Where the tab is rides the URL, and Settings covers a workspace that stays mounted.** The scope
  (`?scope=inbox`, `?folder=<id>`, `?tag=<name>`), the kind, the filter (`?saved=`, `?site=`, `?highlights=1`), a search's words (`?q=`) and the open item are flat
  parameters, each move a shallow `pushState` Next renders nothing for, so Back and Forward walk
  them, a link opens them and a bare `/library` is All items; a kind replaces its entry, a search's
  words ride beside the item as `?find=` until its find bar is on them, and Settings is a layer over
  the inert workspace, since a view held beside the address is one Back cannot reach and a page of
  its own unmounts the item. `apps/web/src/library/library-history.ts`.
- **Settings is one column of Fluid's setting rows beside a section rail.** A row is its label and
  what it does on the left and one control on the right, a list or a field stacked under it, and
  the rail lights the section scrolled to, since a label column beside stacked controls leaves the
  controls ragged and the headings cramped. `apps/web/src/library/settings/settings-chrome.tsx`.
- **What the tab remembers is a field of a persisted store, by whose it is.** The device's (the
  site's theme, the dials, spell check) reach every window, the window's layout opens the next, and
  the account's id goes with the account, each a zod field behind `usePref`, since a pref nothing
  subscribes to grows a sync of its own. `apps/web/src/library/prefs.ts`.
- **Spell check is the tab's attribute.** A browser has no spell-check switch a page can reach, and
  the Mac app's Chromium honours the same attribute, so it is a pref on the document root. `apps/web/src/library/document-prefs.ts`.
- **The tab's text is not selectable unless someone would copy it.** The library's body is
  `user-select: none` and what a person would copy opts in, since selectable by default makes every
  new control remember `select-none`. `apps/web/src/library/styles/globals.css`.
- **The library is home, and an item is shown by its kind.** With nothing open the tab is the grid
  of the rail's scope; an item opens full size in its place, a file in its viewer and a note in the
  editor over its saved body, since a list beside an open item reads saved pages as text files.
  `apps/web/src/library/item/item-view.tsx`.
- **A PDF is drawn by react-pdf, and its text is edited on the page and saved as a new file the
  tab builds.** Pages draw only as they near the view, under pdf.js's own text layer, and Edit text
  lays a button over each line; Save strips the old glyphs from the content stream and draws the
  new words with pdf-lib, in the installed font Local Font Access matches or the closest standard
  14, uploads the file and lands `items.saveEdited`, since the browser's own viewer edits nothing
  and the cloud holds no fonts. The content-stream walk and a font collection's split are ours,
  since no library exposes either. react-pdf runs with `suspense={false}`, since a suspended first
  mount drops the worker and file it was handed and loads again forever; a worker per document,
  since pdf.js breaks a shared port once a document is put away; core-js fills in what pdf.js's
  build calls before every browser has it. `apps/web/src/library/item/pdf/pdf-viewer.tsx`.
- **A scope's listing stands as one value, `listingStanding`.** A read's standing whose answer
  names whose rows it holds: the scope's own, or those of the listing the tab left, of the same
  scope under another kind or order or of another scope, lent so a scope on its way draws no
  skeleton, and asked instead when that listing was empty; the count, the kinds, the selection's
  target and the agent's context each read that one field, since a placeholder flag carried
  beside the standing lets a screen draw the scope left as the answer of one pressed offline.
  `apps/web/src/library/library/listing.ts`.
- **A list's scope draws its view, grouped by its select, not the grid, and an item opens beside
  it.** The groups are `groupsOf`'s, the empty ones offered while the list groups so a note can be
  made in any; moving a row, by its menu or a drag onto a group, is one property op, and a new note
  in a group is made and then set by `newNoteIn`, which opens it however the setting goes, since
  a refused setting leaves a note that was made. With an item open the list keeps its column, its width dragged
  and kept as `listWidth` once the drag ends, however it ends, and ⌘[ and ⌘] step through its rows in the order drawn, since a list is
  worked down row by row. It takes the scope's listing as the grid does, by its standing, and
  draws only its own scope's rows (`ownScopeOnly`), so a list on its way, offline or unread says
  so and is never called empty. `apps/web/src/library/library/list-view.tsx`,
  `apps/web/src/library/item/list-split.tsx`.
- **A list's properties are edited in one popover and land as one `items.setList`.** A rename
  carries `renames`, so what the list holds keeps its values; a deleted property leaves values in
  place, harmless, and the settings are parsed before the write so a name used twice is said here.
  `apps/web/src/library/library/list-properties.tsx`.
- **The grid's selection is a store, of ids or of its scope less those left out.** Finder's
  grammar, a click selecting and a double-click opening, and ⌘A names the scope, read or not, since
  the grid holds only the pages it read; an id the listing no longer shows selects nothing, so no
  effect prunes it id by id, a move to another scope or kind or a scope selection left with no item
  clears it whole, since a scope selection reads the kind shown when a verb runs and would name
  what the chip moved to, and the store outlives an open item, since the selection is the panel's
  subject and the agent's context. `apps/web/src/library/library/library-selection.ts`.
- **A verb that makes several calls is one run, under one toast with Stop.** A chunk of the items
  the device named or one link or file a call, in order, a failure saying how far it got beside
  Delete's Undo of what went, and a delete of more than fifty asks first, since a loop of a verb's
  own says less of what landed. The run is one `BulkState` moved by `bulkAfter`, and the toast only
  shows it (`bulkShown`). `apps/web/src/library/library/bulk-actions.ts`.
- **A verb over a scope the grid read only in part is one ask, which the cell lands.** The device
  holds no id past its pages, so it is a run of one call, shown from the first, whose toast says
  what the cell took, and the grid follows the cell, with no Stop and no Undo of items it never
  named; Empty Deleted is one, and a selection the grid read whole goes by id.
  `apps/web/src/library/library/library-verbs.ts`.
- **A save from the window is a paste or a drop that no field claimed.** Each link and file goes
  where the grid's scope saves, and a file past 100 MB is refused before a byte is queued, since the
  grid has no save field of its own. `apps/web/src/library/library/capture/window-capture.ts`.
- **An item's Info is its fields, and a write shows before it lands.** Info reads `items.row`, which
  wakes no note, and each write shows in the listings at once and rolls back on a refusal, since a
  pin must not lag the press by a round trip. `apps/web/src/library/panel/info-tab.tsx`.
- **Info's properties are props in and an op out.** The panel draws the properties Info read and
  hands back one property op over the value a row showed, which the cell refuses once that value
  moved, since a second reading of the item's query is a second truth.
  `apps/web/src/library/panel/item-properties.ts`.
- **A property's value is typed by its control, never read out of what was typed.** Add property
  takes a name, a type and that type's control, a row is the control of the value it holds, and a
  name the item already has is refused in the form, since a value read as YAML drops
  `Meeting: Q3 review` and turns `02139` into a number.
  `apps/web/src/library/panel/property-fields.tsx`.
- **A pin is the item's `pinnedAt` field, and the cell sets it.** Every device and the agent agree,
  a pinned item leads the grid, and a press asks `items.organize` for what was asked, so nothing
  merges. `apps/web/src/library/cloud/library-writes.ts`.
- **Undo is one queue of presses, each naming a conversation's turns.** A turn goes back once the
  open note stored what was typed, so typing since stays, and every undo waits in press order;
  there is no version history, since ⌘Z and Deleted take back the person's own.
  `apps/web/src/library/agent/undo-queue.ts`.
- **The agent panel is the account's threads.** A conversation is the cell's rows, the same on
  every device, a send carrying the screen it leaves from, since an agent the device runs needs a
  model credential on every device. `apps/web/src/library/agent/agent-panel.tsx`.
- **A file in a note is drawn where the tab draws its files, and one pasted there goes up before its
  block.** The host hands the editor `/v1/blobs/<sha>`, which the cloud serves in ranges, and sends
  a pasted file up first, so the cell never meets a sha it does not hold.
  `apps/web/src/library/item/page-editor-host.ts`.
- **The editor's host is whole the moment it is installed.** A link, a tag, Ask the agent and a
  note the editor makes are answered by the tab's moves, the query client and its store, handed
  over once as the library first renders, since actions bound from a component's effect leave a
  host that does nothing until they are. `apps/web/src/library/item/page-editor-host.ts`.
- **The Mac app's window keeps the system's title bar, so the tab draws the same in every host.** It
  reserves no corner and asks its shell only for the update, since an overlay title bar costs a
  branch per host for a few pixels. `apps/web/src/library/top-bar.tsx`.
- **The Mac app's update is a toast that stays while there is something to do, and Settings says
  every state.** One of the toasts, so it stacks with them and their live region announces it; a
  check that failed found no update, so only Settings says it; the updater is the shell's, so one
  store mirrors what it pushes, keeps its last state over an answer it cannot read, a command's or
  an event's, and nothing downloads or restarts without a click.
  `apps/web/src/library/desktop-updates.ts`.
- **The agent's composer is one state the tab's store keeps, its words with it.** Moved by
  `composerAfter`, a passage quoted by the event that asks about it, since a `useState` per concern
  drops a typed message with the tab that drew it.
  `apps/web/src/library/agent-composer.ts`.

## Suites

- **A suite tests the tab's logic, never a component** (owner decision): logic a screen needs
  sits in a `.ts` beside it, and its suite runs on `node --test`; what a component draws or how
  it takes a click is left to the browser, and Base UI's components are trusted. Why: a DOM
  suite pinned markup and timing rather than behaviour, and cost more than it caught.
  `apps/web/package.json` `test`.
- **A test that logs a console.error fails.** A suite that just logs a defect stays green over it.
  `apps/web/src/test-support/console-error-gate.test-utils.ts`.
- **The tab is a route of the site, and its suites run beside the site's** (owner decision). The
  app serves it and the Mac app's window loads it from there, and `apps/web/tsconfig.json` holds
  it to the Mac app's WebKit stdlib.
  `apps/web/package.json` `test`.
