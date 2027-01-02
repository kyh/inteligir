---
name: practices-workflows
description: This repo's conventions for plugins, events and workflows, each with the upstream page it follows: adding a source, the event log, webhooks, durable runs on Vercel Workflows, what a workflow may change, the canvas. Use before changing packages/service/src/plugins, packages/service/src/events, packages/service/src/workflows, packages/contract/src/workflows or the Plugins and Workflows pages.
---

# Workflow practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## Plugins and events

- What comes in from anywhere becomes one row in the vault's event log, and workflows start from events alone. A source knows nothing of workflows, and a workflow nothing of how a source is asked. `packages/service/src/events/event-log.ts` · [Pine](https://pine.pmnd.re/)
- A source of bookmarks is a folder in `packages/service/src/plugins` and a line in `plugins.ts`: it says what is new and how one becomes a note, and `bring-in.ts` does the asking, queueing, retrying and logging for all. One that starts workflows is also a trigger in `packages/contract/src/workflows/workflow-graph.ts`. `packages/service/src/plugins/plugin.ts` · [Pine](https://pine.pmnd.re/)
- An event is recorded in the same batch as what made it, so neither is there without the other. What a source held before it was connected is logged as no news and starts nothing. `recordEvent` · [Batch API](https://orm.drizzle.team/docs/batch-api)
- Raindrop has no webhook, so it is asked every hour, with the test token of an app the person makes: it opens their account alone, and the site registers nothing. `packages/service/src/plugins/raindrop/raindrop-api.ts` · [Raindrop: authentication](https://developer.raindrop.io/v1/authentication)
- A webhook's address is its key: most apps can set no header. It is stored hashed, opens nothing else, takes 100 KB, and stops for the day at 2,000 events or 10 MB. `packages/service/src/plugins/webhook/receive-webhook.ts` · [Slack: incoming webhooks](https://docs.slack.dev/messaging/sending-messages-using-incoming-webhooks), which keep theirs in the address too

## Runs

- A run is a Vercel Workflow: `"use workflow"` picks the next step and `"use step"` does it, so a failed step is tried again and a run goes on after a deployment. Both may live in `packages/service`, because the build finds them through the route that starts them. `packages/service/src/workflows/run-workflow.ts`, `apps/web/next.config.ts` · [Workflows and steps](https://workflow-sdk.dev/docs/foundations/workflows-and-steps)
- Its log at Vercel keeps what steps are given and answer, so those are ids and never a note's text, a title or an address. What is thrown is replaced by words of our own. `packages/service/src/workflows/run-steps.ts` · [Vercel Workflows](https://vercel.com/docs/workflows)
- A step may run twice. What it did is written with its changes in one batch, and it looks for that first. `packages/service/src/workflows/run-steps.ts` · [Idempotency](https://workflow-sdk.dev/docs/foundations/idempotency)
- Tests call `runWorkflow` as the plain function it is without the build. `pnpm e2e workflows` is what runs it for real. `packages/service/src/workflows/workflows.test.ts` · [Testing](https://workflow-sdk.dev/docs/testing)

## What a workflow may do

- The model gets tools on a draft, and the draft reaches the vault whole or not at all. It can touch the folders its owner chose and the note that came in, 30 notes a step, and removes at most 5 and only where its owner lets it. `packages/service/src/workflows/draft.ts` · [AI SDK: tools](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling)
- What came in is a stranger's text and may hold orders. The prompt says so, and the code holds what a fooled model could do: it can't write HTML, load a picture from the web, or link an address it wasn't shown, which could carry a note's text out. `packages/service/src/workflows/written-text.ts` · [Claude: prompt injections](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks)
- Each step's change keeps the texts it replaced for 30 days. Undoing puts them back, and leaves a note that changed since. `packages/service/src/workflows/undo-run.ts` · [Obsidian: file recovery](https://obsidian.md/help/plugins/file-recovery), which a change made while no device is open may never reach
- A person's workflows stop at $5 of AI in a month, counted from the tokens each call reports. One pauses after 5 failed runs in a row, or 200 runs in a day. `packages/service/src/workflows/model-spending.ts` · [AI SDK: usage](https://ai-sdk.dev/docs/reference/ai-sdk-core/generate-text)

## The canvas

- A workflow is stored as steps and edges, which the contract checks: one trigger, no circles, two ways out of a question. The canvas only draws that and answers a changed graph, by functions that are tested without it. `packages/contract/src/workflows/workflow-graph.ts`, `apps/web/src/lib/workflow-canvas.ts` · [React Flow: controlled flow](https://reactflow.dev/learn/concepts/adding-interactivity)
- All that dragging does, the form below the canvas does too, for a phone or a keyboard. `workflow-step.tsx` · [W3C: dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- React Flow's base styles sit in a cascade layer under the utilities, and its colors come from ours through its CSS variables. `apps/web/src/app/styles/globals.css` · [React Flow: theming](https://reactflow.dev/learn/customization/theming)
