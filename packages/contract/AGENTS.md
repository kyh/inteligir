# Decisions: @repo/contract

`/v1`'s one wire, and the library model both ends of it validate against. Every
client and the service compile against it, so it is zod and oRPC's contract
with no node or react import (`oxlint.config.ts`) and no workspace dependency
in its manifest, and the model's modules take no `crypto` global: the clock,
random bytes and fresh ids are injected.

## oRPC

- **A module that reaches oRPC sits in `rpc/`, and the rest of the contract
  imports neither `@orpc/*` nor that folder.** The editor and the phone's note
  page load the model, and oRPC's builder dies in Expo's DOM bundle at boot
  while every gate stays green. `oxlint.config.ts`.

## The library model

- **The persisted node set is spelled here, below the editor, and it is
  strict.** The phone's native end types an item's blocks by it and loads no
  Plate; an item link is Plate's own mention, its `key` the item's id.
  `packages/contract/src/library/library-nodes.ts`.
- **An item is fields and blocks, and everything else is derived in the same
  transaction.** A frontmatter block would be a second spelling of its columns,
  and each field's cap keeps the largest row, beside a whole body, inside a
  function's 4.5 MB answer. `packages/contract/src/library/derive-item.ts`.
- **A base guards only what a device computed away from the cell, a property's
  op, and a body is no op.** A verb of the cell's reads the fields it changes in
  the transaction that lands them, where a base cannot fail, and a body is
  saved over its own version. `packages/contract/src/library/field-ops.ts`.
- **`/v1`'s write takes a property's op alone.** Every other field moves by a
  verb of the cell's, which asks the reading or tells the note with it.
  `packages/contract/src/rpc/library-contract.ts`.
- **A conflict is a code and a sentence.** A screen that meets one puts back
  what it showed and reads again, so a payload to merge against has no reader.
  `packages/contract/src/rpc/v1-errors.ts`.
- **A folder is an item of kind `folder`, and the tree is built from items' live parents.** A
  second table for folders is a second write per move and a second spelling of a title, and a
  list or a note holds children the same way. `packages/contract/src/library/item-tree.ts`.
- **The tree orders by kind, then title in code point order, with no stored place.** No surface
  drags a folder into place, and a stored key is a write per insert for an order nobody chose.
  `packages/contract/src/library/item-tree.ts`.
- **What may hold what is one table, checked by every writer before a parent lands.** A folder
  holds anything, a list anything but a container, a note notes and saved things; a cycle or a
  kind no parent takes is a conflict. `packages/contract/src/items/item-kind.ts`.
- **What a kind holds is one table, checked on every new item, and the item stays one shape.** A
  link is proven by its address, a file kind by its file and a video or a recording by either; a
  container holds neither, only a list holds settings and only a PDF an edited file, since a
  kind with nothing behind it is a card that opens nothing, and a shape per kind would be a
  second model every reader branches on. `packages/contract/src/items/item-kind.ts`.
- **A list's settings are its `list` field: its properties (text, url or select) and the select
  it groups by, and what it holds keeps each value in its own `properties` by the property's
  name.** Values keyed by name read as themselves in Info, export and the agent's reads; a rename
  is `items.setList`'s `renames`, which rewrites what the list holds in the same transaction.
  `packages/contract/src/library/list-settings.ts`.
- **A live listing never lists a folder or list, and Deleted does.** The tree shows containers,
  so a card is a second place for one, and Deleted is where one is restored.
  `packages/contract/src/library/library-index.ts`.
- **The listing's rules are the model's, pinned first and text in code-point
  order: the fake cell lists in memory, the cloud in SQL held to it.** One
  assembly answers the apps and an agent, and code point is the one order JS
  and Postgres's `"C"` collation share. `packages/contract/src/library/library-index.ts`.
- **A listing page asks by the scope union, and its order is a sort or a
  search's ranks.** A bag of flags lets Deleted take a folder and relevance go
  without words, and each device then flattens the scope its own way.
  `packages/contract/src/library/library-wire.ts`.
- **A row's input is whole once its schema parsed it: a default and a page's
  place are the schema's.** A default the cell supplies is a parse a new row
  forgets, and a cursor read past the schema needs a refusal of its own.
  `packages/contract/src/rpc/library-contract.ts`.
- **One fake cell answers every client's suites, over the cell's own rules and
  held to it by the cases both run.** A fake per client, a rule spelled twice or
  a case copied by hand drifts from what the cell answers.
  `packages/contract/src/test-support/cell-conformance.test-utils.ts`.
- **An item's reading is one field, a union the row and the wire hold as it
  is, and every writer moves it by one function.** Three fields paired by hand
  can badge a failure over a read. `packages/contract/src/library/item-reading.ts`.
- **A saved link nobody named holds an empty title, and its card goes by its
  address.** A made-up name in the person's field has to be made up again to
  ask whether a page may still name the link.
  `packages/contract/src/library/derive-item.ts`.
- **A make's fields are spelled once, and an import's item is a make less its
  place.** An item spelled by hand at each landing reads one way on the device
  that drew it and another once the cell answers.
  `packages/contract/src/library/item-makes.ts`.
- **The library tool table names each tool and describes its effect.** The connector derives
  its hints and each device identifies reads from the same table. The two connector-only reads
  stay in the service. A name spelled in each package lets a rename compile and draw as "Used
  the library".
  `packages/contract/src/library/agent-tools.ts`.
- **Every action a screen takes on the library is a tool too, save what needs bytes or a device
  (a file's upload, imports, a PDF's edit, a device's preferences), the account's security (devices,
  assistants, deletion, a model key), a sweep, and the agent's own threads** (owner decision, Dec 2
  2026). The agent does what the app does; a tool that signs out a device or spends a key would hand
  that to any page the agent reads. `packages/service/src/library/library-tools.ts`.
- **A saved view is a named listing ask, a scope, kinds and words, kept on the account's
  `library_state` row and read with the scopes.** It moves the head and reads as the tree moving,
  so every device's rail follows with no feed of its own, and fifty names fit one row; a grid of
  words offers no scope-wide verb, since a sweep reads no words.
  `packages/contract/src/library/saved-views.ts`.
- **A view's filter is a site, a saved-within span and has-highlights, read from what the item
  already stores.** The site is the host of `url_key`, a highlight a mark in its blocks and the span
  `savedAt` against the clock at the ask, so no column is added and a saved view keeps its meaning
  as days pass. `packages/contract/src/library/listing-filter.ts`.
- **The inbox is a field of the item, apart from its place.** Filing moves a save, so a
  place-based inbox empties itself the moment a rule or the agent files it; a field keeps it
  waiting until the person says done. `packages/contract/src/library/item-makes.ts`.
- **A tag rename moves its family and the `#tags` in notes, outside code; a delete moves only the
  tag and leaves its words.** A rename that left `#work` in a note would bring the old tag back
  on the next derive. `packages/contract/src/library/derive-item.ts`.
- **A sweep names its items by their scope, in a row no tool carries** (owner
  decision). A device reads a scope a page at a time, so no list of ids it
  holds is all of it, and an agent's delete names its ids.
  `packages/contract/src/rpc/library-contract.ts`.

## Items and files

- **A url is read by the platform's `URL`, and its key is the cell's.** Expo's
  `URL` keeps an IDN host as written, so a device only tests an address and
  compares its own spellings. `packages/contract/src/items/item-url.ts`.
- **A device keeps a reading only for its article; the fill, the last reader, keeps a page that
  named itself.** An item saved read is never filled, so a device hands the fill what it could not
  read, and nothing reads after the fill. `packages/contract/src/items/link-fill.ts`.
- **A picture's type is `sniffMedia`'s list and its size a bounded header read, a HEIF's by
  image-size's one handler over the file's head.** That library's detector takes twenty formats and
  a page holding an `<svg>` for a picture, and its handlers walk hostile bytes without a bound.
  `packages/contract/src/items/sniff-media.ts`.
- **No reader decides what a doc is on its own.** A private `.md` rule leaves
  out every `.txt` note and disagrees on a name's case.
  `packages/contract/src/knowledge/doc-file.ts`.
