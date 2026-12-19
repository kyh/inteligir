# packages/ui

Shared components on Base UI, styled as Fluid Functionalism.

## Gotchas

- **Every floating surface is a Base UI primitive**, never a hand-positioned div. A picker is Base
  UI's Autocomplete or Combobox.
- **One size (Fluid's default step), three weights, one accent** (`--fluid-accent`, #6B97FF).
- **Icons are `@untitledui/icons`.** An icon beside a label is its sibling, never inside it.
- **An icon-only button shows `@repo/ui`'s Tooltip**, never the native `title`.
- **`cn` is configured once** so the merge engine knows the roles are sizes.
- **Reduced motion is one policy**, on Base UI's motion path.
- **The card grid is virtualized** and is the React Compiler's one exception.
- **No oRPC imports here.**
