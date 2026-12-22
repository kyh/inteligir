# @repo/editor

The file editor: Plate saving a note's body whole, the dialect's markdown
on Plate's stock reader and writer, and the headless codec an import, an
export and the agent read and write a file through. Its decisions are this
package's [`AGENTS.md`](AGENTS.md).

## Why it exists

The editor is the largest single thing in the product, and its markdown has one
invariant: **a read keeps every letter, and a write keeps what it means**. As a
package, the rule table, the suites that hold its meaning and the kit-parity
guards live together, and every host consumes one editor: the workspace tab
(`apps/web/src/workspace`), the phone's DOM component
(`apps/mobile/src/editor/page/note-page.tsx`) and, headless, the server's codec
(`packages/service/src/workspace/workspace-codec.ts`). It reaches `@repo/contract`
and `@repo/ui`, and no node, oRPC or shell.

## Layout

```
src/
  headless/      what runs with no React, which the service and the page reader load, and nothing
                 else of the editor (`oxlint.config.ts`):
    markdown/    the dialect over Plate's stock markdown: the plugin list, the rule table, the read
                 that refuses with a reason, fence names, the frontmatter fence, `serializeNote`
    codec/       a file as markdown: an import's plan, file and frontmatter, an export's file,
                 the agent's view and edits
    kits/        the base kits the codec's editor is built from, the mirror of the React kits
    body/        a note's body as blocks: what an editor holds, a merge, a body laid in, a writer's edits
    formulas/    a pill's source, what it shows and its nodes
    knowledge/, files/, text/, lib/    a word's matches in a text, a file's instants, the one diff,
                 what a url embeds as
    *.ts         the Slate decode boundary, the dialect's node keys, a picker's input
  kits/          the plugin kits: the shared content kit, the desktop and touch profiles
  nodes/         every node type's component
  file/          a file edited by its id: its editor and its note's saves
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
  (`apps/web/src/workspace/file/page-editor-host.ts`,
  `apps/mobile/src/editor/page/page-host.ts`); every action is required, so a
  host that leaves one out fails to typecheck. `host.ts` is React's door to the
  workspace's titles.
- `file/note-doc.ts`: a note's shared body, kept on the device and synced
  over the host's `notes` port; `file/shared-body.ts` binds it to Plate, and
  `file/file-editor.tsx` is its surface.
- `editor-profile.tsx`: the touch profile a phone host sets around the column.
- `live-editor.ts`: a mounted editor reached by the id of the file it holds.

## Testing

```bash
pnpm --filter @repo/editor test
```

`node --test` (`*.test.ts`, a 512MB heap) for the grammar, the codec, the
matrix and the corpus (`md-matrix.test.ts`, `md-corpus.test.ts` over
`src/test-support/fixtures/`, never formatted), and the kits' transforms on a
headless editor built from the same kits the app runs. No suite renders a
component: a kit holds only logic, and `editor-view.tsx` draws over it.
