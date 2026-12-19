# 0015. The iPhone draws rich UI with Expo DOM

Status: Accepted, 2026-12-19

## Context

Views, blocks and the editor are large web components. Writing them twice, in React Native, would
double the work and break parity.

## Decision

- The iPhone uses Expo DOM components for the editor, views and rich blocks, running the web code.
- Native code is for navigation, lists, the share sheet and the keychain.

## Consequences

- A web feature reaches the iPhone with a thin native wrapper.
- Shared UI that the iPhone draws lives in its own package and takes its data and actions from a
  host (`@repo/views` with its `ViewHost`), never from the web app's queries or router. Web wires
  the host to its commands; the iPhone wires it to native writes and prompts across the DOM
  bridge, one function prop per action.
- A DOM page lives in `apps/mobile/src/editor/page/`, the only folder lint lets draw DOM. Each is
  its own web view and bundle.
