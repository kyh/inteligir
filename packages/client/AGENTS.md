# Decisions: @repo/client

What the library tab and the phone share above the contract, and the extension the waiting saves.
It names no platform and no UI (`oxlint.config.ts`), so the Mac's window, the tab and the phone
say one thing of one library.

## The library on a device

- **The tab and phone use the same oRPC query options.** Each session builds them once.
  The device chooses its page size and what stays visible during a fetch. The shared client
  owns pagination, query keys and conversation streams. `packages/client/src/library-queries.ts`.

- **A device learns what moved by asking `library.changes` for what moved after the head it
  holds: one query observer, asked the moment `library.heads` tells a new head, every minute
  besides while in front, at once on focus and reconnect.** The heads are one streamed `/v1`
  call the device opens again as it ends, so another device's write shows in about a second with
  no socket server, pub/sub or second wire; the beat, focus and reconnect stay TanStack's, for a
  stream that drops. `packages/client/src/library-changes.ts`.
- **What a write waiting in the library's queue is laid over is read again once the queue is
  empty.** An answer of what moved reads an item's body and the threads at once, and the listings
  and rows only after every write that waits has landed and read again, since a read while one
  waits takes it off the screen until it lands. `packages/client/src/library-cache.ts`.
- **One module says what an answer of what moved reads again, for the tab and the phone alike.** An
  item's read goes again only when the copy held is older than the answer's sequence, and a
  thread's by its key, since a copy per device drifts. `packages/client/src/library-cache.ts`.

## A save that waits

- **A waiting save is one queue over its host's key-value store, and a call's outcome moves a save
  one way.** One record shape and one pass for the phone's shares and the extension's saves, and
  one the library refuses is parked with its words, since a queue per host lets one drop what
  another parks. `packages/client/src/waiting-saves.ts`.
- **Two saves that land as one item are kept as one: a save kept while one the same waits takes
  its place, and a refusal of one the same as a parked one joins that row.** The host says which
  are the same (one page for one account, one link with the same words), so a page saved three
  times offline waits and is counted once, and is listed once while the library refuses it.
  `packages/client/src/waiting-saves.ts`.
- **Write the replacement before removing the earlier save.** If storage fills up, the previous
  capture or refusal must still be available after a restart. `packages/client/src/waiting-saves.ts`.
- **The queue reads its store at every step and changes it one step at a time.** Nothing rests on
  memory a stopped host loses, and a try's answer never brings back a save let go while its call
  was on its way, since a read and a write a clear can land between is a save that returns.
  `packages/client/src/waiting-saves.ts`.

## The agent's panel

- **A conversation's logic is one package, and each device draws it** (owner decision). Pure
  functions over the contract's union, so the Mac, the tab and the phone say one thing of one
  conversation. `packages/client/src/agent-send.ts`.
- **A conversation is read once, in order, and each call has one state; a turn is under way from
  a message until a turn ends, and a call its turn ended unanswered is stopped.** `conversationOf`
  is every device's one way in, and reads Stop off the events, since a message sent mid-turn joins
  the turn and the thread list follows a beat behind; a cancelled or cron-failed turn would
  otherwise leave its call spinning.
  `packages/client/src/thread-entries.ts`.
- **A thread's events are one query that follows its stream from after the last one held.** A
  stream the cloud cut or a device left picks up by `lastEventId`, so nothing reads a whole
  conversation again, and an answer of what moved never restarts it.
  `packages/client/src/thread-stream.ts`.
- **A live event asks again what it moved: a message or a turn's end, the threads and what Undo
  takes back; a result or a turn's end, what moved in the library.** The stream is the first to
  know, so Undo shows as a turn ends and the agent's note shows at once, not on the next beat;
  history a first read replays moves nothing. `packages/client/src/thread-stream.ts`.
