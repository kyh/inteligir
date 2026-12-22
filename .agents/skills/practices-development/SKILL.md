---
name: practices-development
description: How this repo expects work to be done and proved (which tooling lives with the developer, which lives in the repo, and what counts as proof a change works). Use before verifying a change end to end, writing a PR's evidence, or adding agent tooling to the repo.
---

# Development practices

How this repo does it, and where each choice is documented. This file is a pointer: install steps, flags and usage live at the linked source, which stays current. Read them there; don't copy them here.

- **Read the linked page before you build.** The link is the source of truth, not the row. If upstream has moved on, follow upstream and update the row.
- **Change the row with the code.** Adopting, dropping or changing a convention changes its row in the same commit.
- **No row without a link.** Where upstream is silent, the row points at the file the choice rests on.

## The repo's tooling and the developer's

| Practice                                                                                                                                                                                                                                       | Where                                              | Upstream                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| The repo commits only what every contributor needs: the `practices-*` skills, its own scripts and agent settings. Workflow skills and the browser agent are each developer's choice: install them at user level, never into `.agents/skills/`. | `.agents/skills/`, `.claude/skills/` (links to it) | [skills CLI](https://github.com/vercel-labs/skills)           |
| Recommended: Matt Pocock's engineering skills, for planning, TDD, debugging and review. Install per its README, at user level.                                                                                                                 | user level                                         | [mattpocock/skills](https://github.com/mattpocock/skills)     |
| Recommended: a browser agent for exploring the running app by hand, agent-browser by default; any works. Install and drive it per its own docs. Exploring finds a problem; a `pnpm prove` flow proves the fix.                                 | user level                                         | [agent-browser](https://github.com/vercel-labs/agent-browser) |

## What counts as proof

Each check answers a different question; a PR passes the ones its change reaches. What each one runs is in its script, not here.

| Practice                                                                                                                                                                                                                                                | Where                                                             | Upstream                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm verify` passes before every push: the static gate, and CI's first step.                                                                                                                                                                           | `package.json` `verify`, `.github/workflows/ci.yml`               | [Turborepo: running tasks](https://turborepo.dev/docs/crafting-your-repository/running-tasks)                                              |
| `pnpm smoke` passes against a running server: the runtime gate CI holds the deployment on, over HTTP with no browser.                                                                                                                                   | `scripts/smoke.ts`, `.github/workflows/ci.yml`                    | [Vercel: Deployment Checks](https://vercel.com/docs/deployment-checks)                                                                     |
| A change a user can see on the site is proved with `pnpm prove <flow>`, and the PR cites `.evidence/<flow>/`. No flow covers it: add one, ending on words only the feature could have put on screen. It is evidence, not a gate, so CI does not run it. | `scripts/prove/`                                                  | [Playwright Library](https://playwright.dev/docs/library)                                                                                  |
| A run signs in as accounts of its own and deletes them, and every row they left, in a `finally`: after a failed flow and an interrupted run too. It drives this machine's app only and refuses a `POSTGRES_URL` that isn't loopback.                    | `scripts/prove/prove.ts`, `packages/service/src/prove-account.ts` | [Playwright: isolation](https://playwright.dev/docs/browser-contexts)                                                                      |
| The Mac app, the extension and the iPhone have no flow. The first two are pinned to the app on 5174 and want a display, the phone a simulator. A PR that changes one passes its suites and says its runtime went unchecked.                             | `AGENTS.md` (Verify a change)                                     | [Playwright: Electron](https://playwright.dev/docs/api/class-electron), [Chrome extensions](https://playwright.dev/docs/chrome-extensions) |
