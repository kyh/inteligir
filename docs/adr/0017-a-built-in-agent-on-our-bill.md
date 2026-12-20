# 0017. A built-in agent on our bill

Status: Accepted, 2026-12-19

## Context

People should be able to use the agent without bringing their own assistant or API key.

## Decision

- The agent runs on eve, served by the deployment, on Claude through Vercel's AI Gateway, on our
  account.
- Each account gets a daily allowance. Each turn's changes form one change set that Undo reverts.
- There is no bring-your-own key. Someone who wants their own plan connects their own assistant
  through the connector.

## Consequences

- We pay inference. The allowance bounds it.
