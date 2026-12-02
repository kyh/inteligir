# @repo/editor

The item editor: Plate saving a note's body whole, the dialect's markdown
on Plate's stock reader and writer, and the headless codec an import, an
export and the agent read and write an item through. Its decisions are this
package's [`AGENTS.md`](AGENTS.md).

## Why it exists

The editor is the largest single thing in the product, and its markdown has one
invariant: **a read keeps every letter, and a write keeps what it means**. As a
package, the rule table, the suites that hold its meaning and the kit-parity
guards live together, and every host consumes one editor: the library tab
(`apps/web/src/library`), the phone's DOM component
(`apps/mobile/src/editor/page/note-page.tsx`) and, headless, the cell's codec
(`packages/service/src/library/library-codec.ts`). It reaches `@repo/contract`
and `@repo/ui`, and no node, oRPC or shell.

## Layout

```
src/
  headless/      what runs with no React, which the service and the page reader load, and nothing
                 else of the editor (`oxlint.config.ts`):
    markdown/    the dialect over Plate's stock markdown: the plugin list, the rule table, the read
                 that refuses with a reason, fence names, the frontmatter fence, `serializeNote`
    codec/       an item as markdown: an import's plan, file and frontmatter, an export's file,
                 the agent's view and edits
    kits/        the base kits the codec's editor is built from, the mirror of the React kits
    body/        a note's body as blocks: what an editor holds, a merge, a body laid in, a writer's edits
    formulas/    a pill's source, what it shows and its nodes
    knowledge/, items/, text/, lib/    a word's matches in a text, an item's instants, the one diff,
                 what a url embeds as
    *.ts         the Slate decode boundary, the dialect's node keys, a picker's input
  kits/          the plugin kits: the shared content kit, the desktop and touch profiles
  nodes/         every node type's component
  item/          an item edited by its id: its editor and its note's saves
  formulas/, mention/                what a person types for a pill and its picker, the `[[` picker
  lib/           a drawing made inert, the page's door to the web
  test-support/  the fake host, memory notes saved as the cloud answers, the corpus fixtures
  *.ts(x)        the editor surface and its in-document affordances, and the host seam
styles-entry.css what a host imports as `@repo/editor/styles.css`: the rules and the sources Tailwind scans
styles.css       the rules, their selectors spelled in `style-hooks.ts`
licenses/        Plate's licence, for the nodes and chrome vendored from it
```

## Seams

- `host-io.ts`: the host, `EditorHost`, a module singleton each host installs
  once through `installEditorHost` ahead of the first render
  (`apps/web/src/library/item/page-editor-host.ts`,
  `apps/mobile/src/editor/page/page-host.ts`); every action is required, so a
  host that leaves one out fails to typecheck. `host.ts` is React's door to the
  library's titles.
- `item/note-save.ts`: a note read and saved whole over the host's `notes`
  port, and `item/item-editor.tsx` its surface.
- `editor-profile.tsx`: the touch profile a phone host sets around the column.
- `live-editor.ts`: a mounted editor reached by the id of the item it holds.

## Testing

```bash
pnpm --filter @repo/editor test
```

`node --test` (`*.test.ts`, a 512MB heap) for the grammar, the codec, the
matrix and the corpus (`md-matrix.test.ts`, `md-corpus.test.ts` over
`src/test-support/fixtures/`, never formatted); then vitest's `editor-dom`
(jsdom, `*.test.tsx`) for every suite that loads a component, the kits included,
since Node runs no JSX, compiled by the React Compiler as the shipped page is. Component tests drive the DOM with
`fireEvent`; `typing-budget.test.tsx` holds typing in a 10k-line note to its
recorded budget.
