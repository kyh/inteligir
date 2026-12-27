# 0044. Each surface is held to the contract by a test

Status: Accepted, 2026-12-27

## Context

ADR 0004 keeps the web, Mac and iPhone in step, and ADR 0016 makes a tool of every action. Both
were kept by memory. Read against the code, the iPhone had no routines, filing rules, delete
forever or undo, and no tool ran a routine or read a view.

## Decision

- The contract's procedures are the list of what the product does. A test in each surface compares
  it with what that surface calls, and fails on a difference without a written reason, or on a
  reason that no longer holds. The exceptions sit in the test, beside their reasons.
- The tools are read from their tags. The web and the iPhone are read from their source, with the
  modules of `@repo/client` they import.
- The Mac app shows the web's workspace, so the web's test holds both. The extension only saves
  pages (ADR 0004), so nothing holds it to the contract.
- **Import and export stay off the iPhone.** Both are done once in a while with files a computer
  holds or takes, up to gigabytes, and the web and Mac do them. This narrows ADR 0004.
- **A connected assistant and the command line can switch the built-in agent; the agent can't.** Its
  own switch would stop the turn that presses it.
- A procedure no surface calls is deleted (ADR 0003), as `routines.runs` was.

## Consequences

- A new procedure fails up to three tests until each surface has it or says why not.
- The tests see that a call is written, not that a person can reach it: a button left out of a
  screen still passes. Flows (ADR 0041) and the iPhone's checks in `docs/releasing.md` cover that.
- What never reaches the contract, such as export or presenting, isn't seen.
