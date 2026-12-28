# packages/ui

Shared React components in the shadcn monorepo layout. Root `AGENTS.md` holds everything shared; this file is what only matters here.

```
src/
  components/      # primitives + custom shared components, flat, kebab-case
  lib/utils.ts     # re-exports cn for the shadcn utils alias
  styles/globals.css
components.json    # shadcn config (its `style` picks the Base UI registry)
postcss.config.mjs
```

- Add a component with `pnpm dlx shadcn@latest add <component>` from this directory.
- Keep the registry's own classes in the components and the stock zinc theme in `globals.css`. Style a one-off where it is used.
- Apps import by explicit path: `@repo/ui/components/<name>`, `@repo/ui/globals.css`, `@repo/ui/postcss.config`. There is no barrel.
- `cn` comes from the `cn` package; `src/lib/utils.ts` re-exports it so `components.json`'s `utils` alias resolves (`@repo/ui/lib/utils` from apps).
- Base UI only: no Radix primitives.
- `exports` names only what exists. Add `./hooks/*` in the same commit as the first file under `src/hooks`.
- Dark styles use the `dark:` variant, which matches `.dark` and everything inside it at zero specificity.
- Reduced motion is one global rule in `globals.css`. Don't add per-component `motion-reduce:` classes.
- This package may not import `@repo/service` or `@repo/db` (lint enforces it).
