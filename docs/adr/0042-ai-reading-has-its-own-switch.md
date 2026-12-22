# 0042. AI reading has its own switch

Status: Accepted, 2026-12-22

## Context

Search by meaning, and the words found in pictures, recordings and YouTube videos, come from
models: each file's text, the pictures and recordings themselves, and the words of a search go to a
model provider. This runs by itself on every save, so a person needs a way to stop it without
giving up the agent, which they ask for one message at a time.

## Decision

- `workspace_state.ai_reading` says whether models may read files and searches for search. It is on
  by default.
- Each place that would send something checks it just before: the `meaning` job, the `file-text` job
  for pictures, recordings and YouTube videos, and the embedding of a search's words. A PDF's words
  are taken from the file on our own server, so they are always read.
- Off, search matches words only. What was already read stays searchable.
- Turning it on asks for the files passed over meanwhile.
- Reading a picture or recording again while it is off is refused with a message that says so.
- The switch is in Settings on the web and Mac and in the workspace menu on the iPhone, with the
  tools `read_ai_reading` and `set_ai_reading`. Undo takes the agent's change back.

## Consequences

- The agent, properties that fill themselves and the extension's folder suggestion follow the
  agent's switch. A person who wants nothing sent to a model turns both off.
- A picture with no words in it is read again each time the switch goes back on.
