# 0027. Search is Postgres full text plus embeddings

Status: Accepted, 2026-12-19

## Context

Search should need no service beyond Postgres and the AI Gateway.

## Decision

- Word search is Postgres `tsvector` built from our own tokenizer, with a trigram index for
  substrings.
- Meaning search is a 512-dimension embedding in pgvector, filled by a job, through the AI Gateway.

## Consequences

- No external search service.
