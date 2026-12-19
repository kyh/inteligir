# apps/web/src/library

The workspace UI: the tab the site serves at `/library`, also shown by the Mac app.

## Gotchas

- **Query keys are oRPC's**, and a write's mutation options sit beside the reads they refresh.
- **Imports and exports run in the tab on a module worker**; the server only lands them. A source
  is an id in `IMPORT_SOURCES` plus a reader in `READERS` (`docs/adr/0012`).
- **A press is a command** (`library-commands.ts`), made once and read by context. One ask stands at
  a time.
- **A workspace scope has one spelling**, `@repo/contract/library/library-scope`.
- **Where the tab is rides the URL** (`library-address.ts`).
- **The Mac window keeps the system title bar**, so the tab draws the same in every host.

## Tests

Node suites over the tab's logic, never a component. A test that logs `console.error` fails.
