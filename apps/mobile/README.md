# @repo/mobile — the inteligir phone

The account's workspace on the iPhone: it reads the cloud through `/v1` with
TanStack Query, whose cache it keeps between launches, edits a note in
`@repo/editor` inside an Expo DOM component, keeps a share
from another app in its outbox until it lands, and draws the built-in agent from
`@repo/client`. Expo and expo-router, styled with nativewind. Its decisions are
this app's [`AGENTS.md`](AGENTS.md).

## Why it is built this way

The runtime the screens use is composed platform-free
(`src/runtime/compose-runtime.ts`), so its suites run it under node; only its
binding to the device (`src/runtime/app-runtime.ts`) needs a phone. One sign-in is
one workspace, made and closed together, and the route guard in
`src/app/_layout.tsx` alone decides which screens exist.

## Layout

```
src/
  lib/       the composition root and its device binding, the /v1 transport, the screens' queries,
             the palette and theme
  auth/      Better Auth's Expo client and its Keychain storage
  login/     signing in, or making an account with an invite code
  editor/    a file's note: page/ is the DOM component, beside it its native half
  blobs/     the bytes of the workspace's files by their hash, cached, and which rows draw a cover
  files/     saves, photos, what a share hands over, the outbox, a file's Info
  workspace/   the Workspace screen: its listing, cards and the saves waiting
  ui/        controls the screens share
  app/       expo-router screens
  styles.css the classes every screen writes, compiled for React Native by nativewind
modules/     the native module this app carries (backup exclusion)
```

## Testing

`pnpm --filter @repo/mobile test` covers the composition (restore, sign-in,
sign-out, revocation) over the contract's fake workspace, what moved and the cache,
the Keychain's accessibility over a stand-in, the transport, the file cache,
the editor's actions, host and policies, the share outbox and the Workspace's
query. `src/app-config.test.ts` holds the resolved config to what App Store
Connect judges, and `src/styles.test.ts` compiles the sheet as Metro does.
`pnpm build` runs `expo export --platform ios`, so `pnpm verify` bundles the
phone and its editor's DOM bundle, then checks the bundle still colors every
class `src` uses and compiles for Hermes (`scripts/check-bundle.ts`).
What needs a device or a person is the phone's smoke list in
`docs/releasing.md` § 5. `src/surface-parity.test.ts` lists what the phone
leaves out of the contract, each with its reason.

## Dev

```bash
pnpm --filter @repo/mobile ios                                              # a development build
pnpm --filter @repo/mobile dev                                              # against the production cloud
EXPO_PUBLIC_CLOUD_URL=http://localhost:5174 pnpm --filter @repo/mobile dev  # against `pnpm dev:web`
```

An edit to the editor's DOM component or to `@repo/editor` reloads like any
other, and Safari's Web Inspector reaches the page in a development build. On a
physical phone Metro's address is plain http, no secure context, so the editor
fails: run `pnpm --filter @repo/mobile exec expo start --tunnel`, or use the
simulator, whose localhost is one. A class just added that draws nothing under
a running `dev` needs `pnpm --filter @repo/mobile dev --clear`. Unset,
`EXPO_PUBLIC_CLOUD_URL` is the production origin (`src/lib/cloud-url.ts`).
Shipping is `docs/releasing.md`.
