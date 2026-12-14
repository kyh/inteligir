# Decisions: @repo/editor

The editor, the dialect it reads and writes, an item's note saved whole, and the grammar, links and
a file's facts it reads.

## Shape

The Plate WYSIWYG: a kit and node per dialect construct, the md-rules table over Plate's stock
markdown, and the item editor (`packages/editor/src/item/item-editor.tsx`) saving its note whole.
A host drives it through the `EditorHost` singleton (`packages/editor/src/host-io.ts`),
installed once per host by `installEditorHost`, so no host keeps a store of its own.
`packages/editor/src/headless/node-props.ts` parses a node's string, number and alert fields, which
arrive from Slate as `unknown`; a whole block parses through the contract's `storableBlockSchema`,
and no read casts.

## Editor and dialect

- **The editor is a WYSIWYG over an item's blocks, and every markdown the codec writes goes through
  `serializeNote`** (owner decision). Plate's stock markdown plus one rule table, meaning the tested
  contract and never bytes, since a byte-exact codec of our own would be most of the editor's code.
  `packages/editor/src/headless/markdown/md-matrix.test.ts`.
- **A read refuses with a typed reason, never a throw.** Markdown (`readMarkdown`) or a tree a
  reader already holds (`readMdast`) nested past `LIST_MAX_INDENT` or `READ_MAX_DEPTH`, or a stack
  that runs out, is `too-deep` and a throwing rule `failed`, and every caller refuses either, so no
  platform reads what another refuses. `packages/editor/src/headless/markdown/md-read.ts`.
- **The markdown runs headless, and what runs headless sits in `headless/`.** The folder reaches
  no React, `@repo/ui`, stylesheet, node or `test-support/` and nothing of the editor outside it,
  and the service, the page reader and the tab's import and export workers import the editor from
  it alone, so the codec runs wherever the library does, and a body read back from what it wrote is
  that body, ids aside. `oxlint.config.ts`.
- **The editor ships its behaviour CSS, and the appearance dials are one declaration.** Every hook
  is spelled once, since a missing sheet fails no other test; the tokens are declared in
  `apps/web/src/library/styles/globals.css`, and the phone's editor sets `--editor-size` 16px or
  more, since iOS zooms smaller text. `packages/editor/src/style-hooks.ts`.
- **Notes speak the inteligir dialect, stock markdown with directives** (owner decision).
  CommonMark and GFM, an item link as Plate's mention `[Title](mention:<id>)`, `:date`/`:formula`
  pills, `$$` math, GitHub alerts, `inteligir-*` fences and `:::` containers; what markdown cannot
  spell is lost on a write, each loss in the changelog.
  `packages/editor/src/headless/markdown/md-rules.ts`.
- **Markdown reading and writing share the fence names in `@repo/editor/headless/fence-langs`.**
  A drifted spelling opens the block as plain code. `packages/editor/src/headless/fence-langs.ts`.
- **A directive the dialect does not name is its text, and typed text stays text.** An unknown
  directive is restored to the bytes that wrote it, and a `:` is escaped only before `date` or
  `formula`, so `10:30` stays as typed.
  `packages/editor/src/headless/markdown/md-text-safety.test.ts`.
- **A directive's name is spelled once, and the rules switch over the names with no default.** The
  plugins restore what the list does not name and the rules read what it does, so a name added to
  one alone fails typecheck, where a default lost the block's fence lines.
  `packages/editor/src/headless/markdown/directive-names.ts`.
- **The dialect has no JSX, and raw HTML is its text.** Its blocks are remark-directive containers
  and a tag is the text it spells, since an MDX tokenizer or a raw html node is a second spelling
  the editor cannot edit. `packages/editor/src/headless/markdown/md-plugins.ts`.
- **A highlight is a mark written `:highlight[…]`; a typed `==…==` makes one, and markdown's
  `==…==` stays text.** A directive the dialect already tokenizes and escapes keeps the mark
  through every read and write, where `==` needs a tokenizer of its own and reads typed text as a
  mark.
  `packages/editor/src/headless/markdown/md-rules.ts`.
- **The alert is the only callout, and the quote's `alert` prop is the whole of it** (owner
  decision). A quote led by `[!NOTE]` to `[!CAUTION]` reads as that alert and writes its marker on a
  line of its own; any other marker, one a write escaped, an `inteligir-callout` fence or a
  `<callout>` tag stays text, since five alerts need no second grammar and a marker kept in the
  words is read again by every surface. `packages/editor/src/headless/markdown/md-alerts.test.ts`.
- **An item's properties are its fields, and only a file has frontmatter.** Info edits them, and
  the title, tags, folder and pin are Info's, so no key has two editors; a `---` fence in a paste
  or an agent's text is a YAML code block. `packages/editor/src/headless/markdown/md-rules.ts`.
- **The Plate slash menu is the insertion surface, and the touch toolbar is its soft-keyboard
  twin.** Each row writes its own fixpoint and no other row's bytes, a touch button is a row of a
  table the desktop reads, and an empty inline equation writes no bytes (owner decision).
  `packages/editor/src/slash-items.ts`.
- **A binding is spelled from the table its listener reads, never as a literal.** The editor's
  three tables and the tab's one, its rows scoped by listener, own every chord, and every label and
  key glyph derives from their rows, since a literal drifts from what the key does.
  `packages/editor/src/mark-shortcuts.ts`.
- **An extract is one undo step, and its note is an item of its own.** The host makes the note of
  the very blocks first, then the removal and the link land as their own undo step, since
  create-or-reuse by title loses the blocks. `packages/editor/src/extract-note.ts`.
- **A pill's display is derived where its source lands, and a source reads its own item's pills by
  name.** Every editor of a note settles it inside the change that touches a pill, outside undo
  when the change is someone else's, and a whole body is settled as it is read and as a new item
  lands with it, since a display only an open editor refreshed is stale to every reader of a closed
  note.
  `packages/editor/src/headless/kits/inline-constructs-base.ts`.
- **A block overlay names its block by node id and subscribes to the document.** A path goes stale
  after an insert above. `packages/editor/src/block-draggable.tsx`.
- **A save keeps every line break.** The model holds both breaks as one `"\n"`, so each saves as a
  backslash break and a url before one is written `<url>`; a save may split a line, never join two.
  `packages/editor/src/headless/markdown/md-stringify.test.ts`.
- **Serializing a note resolves no plugin its editor does not register.** Each such lookup is two
  deep merges per text node, which the patched core skips.
  `packages/editor/src/headless/codec/markdown-doc.test.ts`.
- **The phone runs the desktop's editor through a touch kit, and its rich blocks are read-only in
  the model** (owner decision). Inside a chart, canvas, html, tabs or columns block only a
  whole-block op lands, and a pill's, date's, link's or equation's popover stays shut there, since
  hiding the buttons lets a paste or key in; a link there opens its page instead, as in a note that
  takes no edit, since following a link is a read. `packages/editor/src/nodes/rich-block-lock.ts`.
- **Chart, canvas and html draw through one shell.** A block gives its parse, its view and its
  structured editor, and the shell holds the mode, the raw editor, the degraded view and the frozen
  check, since a lifecycle copied per block drifts. The raw editor's draft keeps the payload it was
  typed over, so one the agent or a laid body changed meanwhile asks (Reload or Save anyway) before
  Save writes over it. `packages/editor/src/nodes/rich-block-chrome.tsx`.
- **A node that hides part of its text moves the caret out of it.** A tab switch and a diagram's
  preview hide by a class while the selection stays the model's, so a caret left inside types
  unseen; `leaveHidden` moves it to the start of what now shows, or drops it where nothing does.
  `packages/editor/src/nodes/hidden-caret.ts`.
- **A Mermaid fence is drawn by Pele, synchronously, and its theme is CSS.** Pele reads Mermaid
  into SVG with no dependency in each change's layout effect, where mermaid.js is 2 MB, async and
  bakes its theme into its DOM. `packages/editor/src/nodes/code-block-mermaid.tsx`.
- **A diagram loads nothing, and its markup becomes nodes only through the inert-SVG parse.**
  Nothing remote draws in an item, so only the svg namespace's elements survive, less every
  script, handler and outside reference. `packages/editor/src/lib/inert-svg.ts`.
- **A long note renders in runs of a hundred blocks that skip paint off screen, every block
  mounted.** Slate needs every node's DOM for a selection or find, so runs replace virtualization,
  and where WebKit keeps no scroll anchor the editor keeps one.
  `packages/editor/src/run-anchoring.ts`.
- **An item is edited by its id, read whole and saved whole a second after typing stops.** One save
  in flight, at most 5 s after the first unsaved edit, over the version it was read at, and a stale
  answer merges by block, since a body's version is all of a note's concurrency; a leave asks the
  saver's `holds`, which also says what is unsaved. `packages/editor/src/item/note-save.ts`.
- **A note's two timers have one owner each.** The pause is `next`'s, armed whenever a started,
  idle note is unsaved, so everything a send waits on calls it as it changes (a key, a bound body,
  a row, the agent's edit ending, the connection); the retry is the failing phase's, cleared by
  leaving it, since a handle two paths share is one either can cancel. Only a request that failed
  enters failing, and it is sent again after 1, 2, 5, 10, then every 30 seconds until one saves, and a send that is declined, or a connection
  that goes, leaves the note idle for the pause. `packages/editor/src/item/note-save.ts`.
- **A note's saver starts and closes with its surface, any number of times.** React runs an
  effect's setup, cleanup and setup again over one instance, so a close ends a start, not the
  saver: it flushes, stops waiting on what is in flight and keeps that unsaved, and the next start
  opens or reads the latest and saves on. Each start owns its refresh requests. Reopening never
  waits on a refresh from a previous start, and a late response cannot replace the current note.
  `packages/editor/src/item/note-save.ts`.
- **A body saved elsewhere is laid into the open editor, not drawn anew, over the caret the page
  shows.** Its block changes land outside undo with every guard let by, so the caret, the scroll
  and undo stay; the caret is read off the page first, since slate-react reads a moved one on a
  throttle and writes back the one it read last; only a body that can't be laid redraws.
  `packages/editor/src/headless/body/lay-body.ts`.
- **A save small enough to outlive the page goes as a keepalive request, one at a time, its answer
  read.** A browser holds 64 KiB for all of a page's keepalive requests, so a larger unsaved note
  arms the browser's unload ask instead (`unloadLoses`). `packages/editor/src/item/note-save.ts`.
- **The agent's edit holds the open note's saves from its tool_use to its result, never its
  typing, while the library tab follows its thread.** What is typed saves first, and what is typed
  during the call merges into what the agent left once it ends, a minute at most: a save mid-call
  would make the agent's edit stale, a read-only note drops keystrokes, and a hold whose stream
  dropped must not keep a note for good.
  `packages/editor/src/item/note-save.ts`, `packages/client/src/agent-note-holds.ts`.
- **A note holding a block too large to store saves nothing until it is split, and says so.** Its
  reading is partial (`bodyOfValue`), and the saver holds the save behind a notice as it does a
  full note, and keeps nothing on the device with no connection either, since a save or a reopen
  without the block deletes words still on screen; an agent's edit that would grow one is refused. `packages/editor/src/headless/body/note-blocks.ts`.
- **A paste of more than half of what a note holds is refused whole.** The note's next save would
  be refused as full, taking the typing around the paste with it.
  `packages/editor/src/item/paste-cap.ts`.
- **A `[[` typed on a device names an item by the title its card shows, never an alias, and a
  title two items show links neither.** The picker lists and ranks each item by that title, so
  `]]` links only what a row would show, and only where the cloud's own `[[Title]]` would; an
  alias names an item for text an import or an assistant writes, which the cloud reads. Until the
  host hands the titles (`libraryTitles` is null) a link shows its stored title and opens by id,
  and the picker offers no Create, since an empty library makes a title that exists a new note.
  `packages/editor/src/mention/mention-rows.ts`.
- **The editor's host speaks the library: an item by its id, a file by its sha.** `openItem`,
  `readItemBlocks` and `notes` take ids, and `fileSrc` and `readFile` a sha, since paths a host
  mapped to items let two titles share one. `packages/editor/src/host-io.ts`.
- **A file in a note draws from an address the host hands, and drawing reads no bytes.** An
  `<img>` or a `<video>` loads, caches and seeks it, since every block of a note is mounted and a
  read of the bytes fetches each file whole at open; the phone's host reads them once a file, and
  Download where a host hands `readFile`. `packages/editor/src/nodes/library-file.ts`.
- **A file pasted or dropped into a note is kept before its block is written.** The host keeps it
  by sha (`keepFile`), and only an editor whose edits still reach the note inserts the block, since
  bytes held until a pause are lost to a quit; the note's saver counts each keep still running as
  unsaved, so a leave waits on it. `packages/editor/src/kits/image-kit.ts`.
- **A fold is the device's view state, and holds none of the library's words.** It sits in local
  storage as the heading's block id, dropped on leaving the account, since a fold in the library
  makes every fold a write. `packages/editor/src/heading-folds.ts`.
- **A table cell keeps a code span's and an equation's pipes, and its `<br/>` parts its blocks.**
  gfm splits a row at every bare pipe and the writer joins a cell's blocks with `<br/>`, so both
  read back as written. `packages/editor/src/headless/markdown/md-rules.ts`.
- **With no connection a note takes edits and keeps them on the device** (owner decision: one
  person, offline editing). The saver writes what is unsaved, with the version and blocks it was
  typed over, to the host's `unsent` store instead of sending, reopens it on the next open (with no
  connection too) and saves it once back, where a stale save merges by block as any other; a leave
  or a close then loses nothing, so `holds` and `unloadLoses` ask only when the device refused the
  write; one
  person rarely edits a note on two devices apart, so a conflict is the existing ask. A file still
  needs a connection to be kept; the tab keeps it in its page's storage, the phone in native's.
  `packages/editor/src/item/note-save.ts`, `packages/contract/src/library/unsent-note.ts`.
- **A note that takes no edit refuses one in the model.** In Deleted or in conflict, it drops every
  local op but a selection, and a node hides its controls by the one `useFrozen` (the note is
  read-only, or the touch kit's lock holds the node), since Plate's `readOnly` gates handlers and
  drawing, never a transform, and a control drawn over a refused op is a dead button.
  `packages/editor/src/edit-guard.ts`, `packages/editor/src/nodes/rich-block-lock.ts`.
- **A key typed before a picker's input has focus is its query.** Slate drops an insert in the
  picker's void, so `PickerRaceKit` lands it in the hidden text and the input types it in.
  `packages/editor/src/headless/combobox-input.ts`.
- **A picker's cancel lands its text and caret by its cause, and a selection made elsewhere
  stands.** A key puts the caret at the picker's spot and focuses the editor; a deselect restores
  what was typed and moves nothing, as Plate's stock input does, since a caret pulled back to the
  picker undoes the click that closed it. `packages/editor/src/headless/combobox-input.ts`.
- **Every editor of a note keeps its blocks' ids and fixes its nodes alike.** A save, a merge and a
  laid body match blocks by id, and a body one kit stores opens unchanged in another.
  `packages/editor/src/stored-kits.test.ts`.
- **A body saved over a newer one merges by block id, and lands nothing when a block changed on
  both sides apart.** A block one side changed takes that side's, an edit beats a drop, and the
  order is theirs unless only this side moved blocks, since a whole-body overwrite loses someone's
  words. `packages/editor/src/headless/body/merge-blocks.ts`.
- **The editor and `@repo/ui` reach no oRPC module.** Expo's DOM bundle compiles
  classes to functions and oRPC's builder dies under that at boot while typecheck stays green, so
  lint refuses `@orpc/*` and `@repo/contract/rpc/`, the contract's one folder that reaches it.
  `oxlint.config.ts`.

## The grammar, links and a file's facts

- **Every reader parses through one plugin list, and no input throws out of it.** The codec, an
  import, a paste and the editor read through `MD_REMARK_PLUGINS`, and an unused definition or a
  footnote stays the words written, since two grammars drift; a saved page's tree is parsed by
  none, and read by the same rules. `packages/editor/src/headless/codec/md-corpus.test.ts`.
- **An md url has one reading, and only an import resolves one by path.** Past the import an item is
  reached by id and a file by sha, and only an http(s) url reaches the browser, since no item has a
  path to resolve against. `packages/editor/src/headless/codec/import-plan.ts`.
- **An import takes off a sole top folder only when it holds `assets/`.** An
  Obsidian vault's top folder is one the person named.
  `packages/editor/src/headless/codec/import-plan.ts`.
- **A `[[…]]` names what the resolver answers to.** Obsidian's links are read only where markdown
  comes in from outside, and `.md` is the one extension a link leaves off, so a `.txt` note links
  as `[[todo.txt]]`. `packages/editor/src/headless/codec/link-resolve.test.ts`.
- **An agent's view is written a group at a time: a list with what nests under it, any other
  block alone.** A group's place in the text is where it was written and a page writes only its own
  groups, each once, ending before the one that would pass its budget, since finding a block's
  place after one write of the whole means replaying how the writer nests and joins.
  `packages/editor/src/headless/codec/item-view.ts`.
- **An agent's edit writes in the note alone, matches once there, and reads again only the groups
  it touches.** An empty old text adds after the note and one that reaches the article is refused,
  since a refresh replaces the article; only the note is written to match in, and the article only
  to tell an old text in it from one nowhere; the blocks read again keep their ids by content.
  `packages/editor/src/headless/body/item-edit.ts`.
- **Markdown written into a body is read by `readBody` at every door, and an edit's new text as
  part of one.** A new note, a save's note, an imported bookmark's note and an edit's text read the
  same text as the same blocks, but for a pill's display, which only a whole body can settle, and
  refuse it whole where a block cannot be stored; a saved page's tree is stored by the same rules,
  only a file's import reads frontmatter, sections and held files, and only those two leave such a
  block out and count it. `packages/editor/src/headless/codec/read-body.ts`.
- **A library that answers by query is read in one round: the codec runs once over what is known,
  recording each ask, and once more over the round's answers.** A run asks nothing the first did
  not but the title of an item a title named, which that title's answer carries, while a query per
  ask is a round trip per link. `packages/editor/src/headless/codec/one-round-lookup.test.ts`.
- **An export writes each item as the file its import reads back.** Its keys are written beside
  the reader and read back by it, so a property no key can spell is left out and counted, never
  turned into a field; each file sits in the folder of its bytes, named with an extension of their
  type, which the caller reads before it writes, since an import reads a file's kind off its name.
  `packages/editor/src/headless/codec/item-export.ts`.
- **A markdown file's facts are its frontmatter keys, and one reader reads them.** An import's plan
  and its landing both read through `readFrontmatter`, each key one row and the title its `title`
  key, else the filename, since a second reader plans a title or an address the landing reads
  otherwise. `packages/editor/src/headless/codec/item-fields.ts`.
- **A file's `kind:` is a claim, kept only where its address or a file it holds proves it.** A
  link with no address or a PDF whose file is missing lands as a note with its words, a video or
  a recording with no address takes the file in its body as its own, and `folder` or `list`
  stays a property, since a folder is a path and a foreign note's key must not hide it from
  every listing. `packages/editor/src/headless/codec/item-markdown.ts`.
- **The `[[` picker is Plate's mention input, over the library's titles.** A pick is a mention by
  the item's id, so no rename breaks it, and its rows are data handed to Base UI's Autocomplete,
  since a trigger and input of our own respell what Plate's mention does.
  `packages/editor/src/kits/mention-kit.ts`.
- **A kit is logic and holds no component; the editor's view draws over it by key.** Each kit's
  plugins load on Node, where the suites build a headless editor from the same kit the app runs,
  and `editorViewOf` hands `usePlateEditor` each node's component and each plugin's render
  (Plate's `components` and `override.plugins`) plus the plugins that only draw.
  `packages/editor/src/editor-view.tsx`.
- **Suites are node tests of the editor's logic, never of what it draws.** A transform, a
  normalizer, a codec or a save is tested on a headless editor; markup, focus and pointer
  behaviour are Plate's and Base UI's, and no suite renders a component.
  `packages/editor/package.json`.
