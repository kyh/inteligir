# apps/mobile

The iPhone app: Expo, native navigation and lists, the share sheet, and the editor and views in
Expo DOM components (`docs/adr/0015`).

## Gotchas

- **The DOM editor is one chunk built by `expo export`**, its fonts inlined, shipped in EAS updates.
- **Native reaches a DOM component only through its actions and props.** The web view opens links
  in Safari and refuses other navigation.
- **A production DOM component sets its content policy before it draws.**
- **The runtime is built once in the root layout**; screens read it from context.
- **The key-value store is excluded from device backup; cached files live in the purgeable cache.**
- **The session is Better Auth's Expo client, in the Keychain, this device only.**
- **Hermes gaps are filled by core-js, imported once in the runtime.**
- **`build` fails when a color class in `src` has no color in the bundle, or Hermes can't compile it** (`scripts/check-bundle.ts`).
  Expo finds the Tailwind setup by file name (`postcss.config.js`, `.mjs` or `.json`), and skips any
  other name without an error: every `className` then does nothing.
- **NativeWind pins are its release-candidate pair**; don't bump one alone.
- **The app's version is the root `package.json`'s.** It ships through EAS to TestFlight from the
  owner's machine.
