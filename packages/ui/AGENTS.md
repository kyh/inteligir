# packages/ui

Shared React components in the shadcn monorepo layout, from [Fluid Functionalism](https://www.fluidfunctionalism.com/llms.txt)'s registry in its Base UI version. Root `AGENTS.md` holds everything shared; this file is what only matters here.

```
src/
  components/ui/   # Fluid's components, as its registry writes them
  components/      # our own, built from those: UiProvider, the confirm dialog, toasts, Spinner
  hooks/ lib/      # what Fluid's components import, also as written; lib/utils.ts re-exports cn
  styles/globals.css
components.json    # shadcn config; names the @fluid registry
postcss.config.mjs
```

- Add a component from this directory with `pnpm dlx shadcn@latest add @fluid/base/<component>`, and read `https://www.fluidfunctionalism.com/docs/<component>.md` before using it. Then read the diff: the CLI rewrites `lib/utils.ts`, appends to `globals.css` and can add packages nothing imports.
- Leave Fluid's files as installed, so an update can replace them. Style with props and `className` where a component is used. Lint and format skip these files; the type check doesn't.
- Where Fluid has no component (toasts, skeletons), ours uses its tokens.
- `UiProvider` wraps each app once. It sets corners, size, icons and reduced motion for every component.
- The components change weight without changing width only if the app loads Inter with its `opsz` axis as `--font-sans`.
- Apps import by explicit path: `@repo/ui/components/ui/<name>`, `@repo/ui/components/<name>`, `@repo/ui/globals.css`, `@repo/ui/postcss.config`. There is no barrel.
- Icons come from `@untitledui/icons`.
- Base UI only: no Radix primitives.
- `exports` names only what exists. Add `./hooks/*` in the same commit as the first hook an app imports.
- Dark styles use the `dark:` variant, which matches `.dark` and everything inside it at zero specificity.
- Reduced motion is one global rule in `globals.css`. Don't add per-component `motion-reduce:` classes.
- This package may not import `@repo/service` or `@repo/db` (lint enforces it).
