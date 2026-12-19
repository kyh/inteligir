# packages/client

Device logic shared by the web tab and the phone, above the contract.

## Gotchas

- **The tab and the phone use the same oRPC query options.**
- **The save queue writes the replacement before removing the earlier save**, and reads its store
  at every step.
- **A conversation's logic lives here; each device only draws it.**
