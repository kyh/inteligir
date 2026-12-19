# tools/repo-guards and tooling

Cross-workspace checks no other tool makes, and the repo's tooling rules.

## Gotchas

- **A guard is for a rule spanning workspaces that no tool checks.** Today: product words.
- **The React Compiler is on for every bundle.** A hook or component defined inside a function
  breaks the extension's and the phone's builds.
- **A tooling pin carries its reason beside it.**
- **A dependency two workspaces name is spelled `catalog:`.** An update sweep skips the Expo SDK's
  names.
- **A turbo cache key names everything its output reads.**
- **A pnpm patch fixes what upstream won't, and a test fails without it.**
- **A script is TypeScript that Node runs as it stands**: no tsx loader, `.ts` imports.
- **`@repo/service` imports nothing from `next`**: `apps/web`'s `register()` hands it `after()`.
- **Tests sit beside their module** (`*.test.ts`), shared helpers in `test-support/`.
- **Every tsconfig extends `@kyh/tsconfig`.**
- **Lint is type-aware, every landmines rule at error, except those turned off in
  `oxlint.config.ts` with their reason beside them.**
