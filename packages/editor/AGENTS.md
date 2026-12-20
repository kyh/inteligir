# packages/editor

The Plate editor and the markdown dialect. Decisions: `docs/adr/0026`, `0013`.

## Gotchas

- **What runs headless (codec, markdown) sits in `src/headless/`** and imports no React.
- **A directive's name is spelled once** (`headless/markdown/directive-names.ts`), and the rules
  switch over names with no default. An unknown directive stays its text.
- **The dialect has no JSX, and raw HTML is its text.**
- **A key binding is spelled from the table its listener reads**, never as a literal.
- **A kit is logic and holds no component**; the view draws over it by key.
- **The editor and `@repo/ui` import no oRPC module.**
- **Every reader parses through one plugin list, and no input throws out of it.** A read refuses
  with a typed reason.
- **The phone runs this editor through a touch kit** inside an Expo DOM component.

## Tests

Node suites over the editor's logic, never over what it draws. Markdown fixtures live in
`src/test-support/fixtures/`.
