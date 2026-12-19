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
