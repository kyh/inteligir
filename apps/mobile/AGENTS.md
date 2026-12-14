# Decisions: @repo/mobile

The phone: its editor, its cache, its shares and its files, the agent, its look, and how it ships.

## The phone's editor

- **The phone's editor is an Expo DOM component over `@repo/editor`, built by `expo export` and
  shipped in EAS updates, on react-native-webview** (owner decision). One editor on every device, a
  fix a JS update, and react-native-webview's navigation policy and keyboard raised by code.
  `apps/mobile/src/editor/page/note-page.tsx`.
- **The phone's editor is one chunk, its fonts written into its sheet.** An exported page fails to
  load a lazy chunk it split off (`EXPO_NO_BUNDLE_SPLITTING`) or a file the export moved.
  `apps/mobile/inline-fonts.js`.
- **Native reaches the phone's editor only through its actions and props, and the web view is one
  policy.** Actions answer in JSON and props are a few primitives sent every render, since a
  handle into the editor is lost with each reload.
  `apps/mobile/src/editor/page/library-actions.ts`.
- **The web view hands a web link a tap followed to Safari and refuses the rest.** Its origin list
  admits every address, since the library hands what that list refuses to the OS before the policy
  runs. `apps/mobile/src/editor/web-view-policy.ts`.
- **A production editor inserts its content policy before it draws, and opens no connection.**
  Expo's door into the page carries no nonce, so only the editor's own script may run, and the
  library is reached only through native's actions. zod runs jitless, set by the page's first
  import, since it decides to compile a parser with `Function` as each schema is built, and a
  compiled parser throws under the policy on every save; a suite pins that first import.
  `apps/mobile/src/editor/page/page-policy.ts`.
- **The phone saves a note whole as every device does, through native's `readNote` and `saveNote`,
  and reads what it last held with no connection.** It turns read-only only when the network goes,
  never as the app goes behind, since React Native hears the app leave about a quarter second
  before the page hears it hidden and a read-only note would never send its hidden flush.
  `apps/mobile/src/screens/use-note-page.ts`.
- **A note page's life is one value**, since a second ask or leave must not be representable, and
  it owes a new note's focus only until its page is first released, so Back never raises the
  keyboard again. `apps/mobile/src/editor/note-page-life.ts`.
- **New note opens with the caret at the end and the keyboard up, and a tag chip does nothing on
  the phone** (owner decision). `apps/mobile/src/editor/page/page-host.ts`.

- **A note's typing kept offline is native's, by item, and the page reads it before it draws.** The
  DOM page's own storage outlives a sign-out it cannot see, so the page host keeps what the saver
  hands it in memory and in `unsent:` keys of the phone's storage, which `forgetAccount` clears,
  and the note page waits on that read so the saver opens over it.
  `apps/mobile/src/editor/unsent-store.ts`.

## Cloud and accounts

- **The phone's runtime is built once, by the root layout, and every screen reads it from
  context** (`useRuntime`, `useLibrary`), never from a module. Why: a screen names what it needs,
  and a suite hands it a runtime of its own. `apps/mobile/src/runtime/runtime-context.ts`.
- **On the phone, the runtime that moves a value is the one that notifies.** A sign-in is one
  state under one writer, its library made and closed together and the screens' session read off
  it, so a revocation any call hears ends it for all, once, and the route guard alone decides which
  screens exist. `apps/mobile/src/runtime/compose-runtime.ts`.
- **The phone reads through TanStack Query, its cache kept between launches, and no write is kept
  or paused.** What was last read shows offline and a write made there is refused at once
  (`networkMode: "always"`), since the cloud keeps the truth and only a share waits.
  `apps/mobile/src/runtime/compose-runtime.ts`.
- **Moving to Deleted and restoring refresh items and listings only.** Refreshing the whole
  library restarts a live conversation and makes the write wait for its stream to end.
  `apps/mobile/src/runtime/compose-runtime.ts`.
- **A save that lands refreshes the listing from the saves' one `landed` port, and a screen's save
  runs in `useMutation`**, so no caller invalidates and a pending save holds a second one.
  `apps/mobile/src/items/phone-saves.ts`.
- **Whether the phone reaches the cloud is one store: in front and online.** The shares waiting and
  the session's check read it and nothing derives it again, since two derivations disagree at
  `inactive`; an open note reads the network alone, since it saves as the app goes behind.
  `apps/mobile/src/runtime/compose-runtime.ts`.
- **The phone's key-value store is out of the device backup, and its files are in the cache**
  (owner decision). A restore onto another phone would send waiting shares under nobody's sign-in,
  and a sign-in, sign-out or revocation clears the cache, shares and files.
  `apps/mobile/modules/backup-exclusion`.
- **A file's bytes are kept by their hash, fetched once, in the purgeable cache, and a row's cover
  is that file, judged once from its bytes.** React Native's Image decodes it at the row's size,
  and a GIF, whose frames it decodes whole, or a picture past `FILL_LIMITS.coverMaxPixels` shows
  the placeholder, since a few bytes can name a bitmap that kills the app on every launch. A fetch
  that fails throws, so the screen's query retries it and says unreachable, while a file the cloud
  holds none of answers null. `apps/mobile/src/files/file-cache.ts`.
- **The phone signs in with a Better Auth session, kept by its Expo client in the Keychain, this
  device only, while unlocked.** Every call sends it under `expo-origin` with `credentials: "omit"`,
  since a credential of the phone's own is a second kind of sign-in for no gain.
  `apps/mobile/src/auth/keychain-storage.ts`.
- **A device signs out through Better Auth's own `/api/auth/sign-out`, and no
  unreachable cloud holds that sign-out open.** The phone drops its copy first
  and keeps the session if the copy will not go; a tab, holding nothing, ends
  the session first. A session the cloud ended drops its cookie even when the
  copy will not go, and the copy it owes clears at the next launch before
  anything opens, since a kept cookie would reopen it offline.
  `apps/mobile/src/runtime/compose-runtime.ts`.
- **A phone save is one create where the library's scope saves.** A link waits for the cloud's
  fill and a thought is a note named by its first line, and a save, a new note or a delete needs a
  connection and says so, since only a share waits. `apps/mobile/src/items/phone-saves.ts`.
- **A phone photo is an image item of its own, at most 2048px with no EXIF, a JPEG unless it was a
  PNG.** The Mac's editor draws no HEIC, no location may reach the library, and a JPEG draws
  transparency black. `apps/mobile/src/items/photo-plan.ts`.
- **A share is a save the app makes, kept on the phone before its first call until it lands; the
  share extension only hands it over.** The outbox, `@repo/client`'s waiting saves over the phone's
  store, sends what waits at each launch and each time the phone is back in front and online, so
  it lands once, and a sign-out with any asks, then discards them (owner decision).
  `apps/mobile/src/items/share-outbox.ts`.
- **A shared text's link is read whole, to its last character.** Every spelling of the link comes
  out with its lines kept, since expo-share-intent's `webUrl` stops at a bracket, a comma or an
  accented letter and saves the wrong page. `apps/mobile/src/items/link-in-text.ts`.
- **The phone asks the account's built-in agent, online only, drawing natively what
  `@repo/client` says of a conversation.** A send and a Stop are refused offline as
  every phone write is, since a turn runs in the cloud, and Undo of a turn is the Mac's or a tab's.
  `apps/mobile/src/app/agent/[thread].tsx`.
- **A conversation keeps to its end in a plain `ScrollView`, until the reader's own drag, fling
  or status-bar tap.** An inverted list sits a short conversation at the screen's foot, unlike the
  tab's, and moves what a reader scrolled up to as the reply grows, and an offset read as content
  grows says the end moved, not that the reader did. `apps/mobile/src/ui/follow-end.ts`.

## The look

- **The phone is styled with NativeWind over the app's own tokens, as kyh/init's phone is** (owner
  decision). One sheet's light and dark variables, named as the web's tokens, and `palette.ts` only
  for a colour React Native takes as a value, since `StyleSheet.create` respells it per screen.
  `apps/mobile/src/styles.css`.
- **The phone's style pins are NativeWind's release candidate pair, set up as its install says, and
  a rem is the web's.** nativewind 5.0.0-rc.1, react-native-css 3.1.0-rc.1 and lightningcss 1.30.1
  exact, since a later lightningcss may fail to read the sheet. `pnpm-workspace.yaml`.
- **A multi-line phone field is padded `pt-*` and `pb-*`.** `py-*` compiles to `paddingBlock`, and
  iOS gives a multi-line `TextInput` with no `paddingTop` its own 5.
  `apps/mobile/src/styles.test.ts`.

## Shipping

- **What the shared packages call that Hermes lacks is core-js's, imported once in the runtime.**
  Hermes has no `Array.prototype.toSorted`, the lint refuses `sort`, and a phone that cannot sort
  its waiting saves never opens its library; a run on a phone is what finds the next one.
  `apps/mobile/src/runtime/app-runtime.ts`.
- **The phone ships through EAS to TestFlight, and an unset cloud URL is the production origin on
  both clients.** iPhone only (owner decision), credentials and build numbers EAS's, and
  `PRODUCTION_CLOUD_ORIGIN` the one fallback, since per-profile env respells the origin.
  `apps/mobile/eas.json`.
- **The phone carries no third-party notices.** Metro writes no licence file, so notices need a
  list made on every path that bundles the phone (`expo start`, `expo export`, an EAS build and an
  EAS update) or a new dependency, and a screen to show them where the phone has no Settings; that
  tool is the owner's call. `apps/mobile/package.json`.
- **The phone's version is the product's, and its share extension a signed target of its own.** A
  JS-only fix is an EAS Update to builds of the same fingerprint and a native change a new build
  (owner decision); its bundle id, encryption answer and required reasons are held to what App Store
  Connect judges. `apps/mobile/src/app-config.test.ts`.
