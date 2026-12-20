# 0016. One contract, and tools are tagged procedures

Status: Accepted, 2026-12-19

## Context

The app, the built-in agent, the connector and the command line all act on the workspace.

## Decision

- One oRPC contract in `@repo/contract` defines every procedure, served at `/v1/rpc`.
- A procedure tagged `mcp.tool` is a tool: the connector, the built-in agent and the `inteligir`
  command all expose it.
- Everything a person can do in the UI is also a tool, except steps that need bytes or a device.

## Consequences

- A new feature ships with its tool, its prompt line and its command in the same commit.
