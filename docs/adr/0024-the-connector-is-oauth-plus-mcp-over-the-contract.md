# 0024. The connector is OAuth plus MCP over the contract

Status: Accepted, 2026-12-19

## Context

People's own assistants (Claude, ChatGPT) should reach the workspace with consent.

## Decision

- Assistants connect through Better Auth's OAuth provider with PKCE and client metadata documents.
- Tokens are opaque, stored hashed and scoped to `/mcp`. Each call re-reads its grant, so a
  disconnect takes effect at once.
- The tools are the contract's tagged procedures, filtered to reads for a read-only grant.
- `/mcp` refuses a foreign `Origin` first.

## Consequences

- The connector gains every new tool automatically.
