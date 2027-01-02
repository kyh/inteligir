---
name: practices-ai
description: This repo's conventions for calling AI models, each with the upstream page it follows: Vercel's AI Gateway, embeddings, storing and comparing them in Turso, having a model write, the stand-in for tests. Use before changing packages/service/src/meaning packages/service/src/topics or packages/service/src/workflows, or adding a call to a model.
---

# AI practices

Each entry is a convention, where it lives, and the upstream page it follows. Read the page before you build on an entry: the page wins. `AGENTS.md` → Rules that matter says how to add or change one.

## The model

- Models are asked through Vercel's AI Gateway with the AI SDK. On Vercel a deployment signs in with its own token, so whoever runs a site sets no key; anywhere else takes `AI_GATEWAY_API_KEY`. `packages/service/src/meaning/model.ts` · [AI Gateway: OIDC](https://vercel.com/docs/ai-gateway/authentication-and-byok/oidc)
- Every call asks for providers that don't train on what they are sent. [Disallow prompt training](https://vercel.com/docs/ai-gateway/security-and-compliance/disallow-prompt-training)
- A refusal is told to the vault's owner in words that say what to do, by its status, and never breaks a search: words alone still find notes. `packages/service/src/meaning/model.ts` · [AI SDK: error handling](https://ai-sdk.dev/docs/ai-sdk-core/error-handling)

## Embeddings

- A note is embedded in passages, each with the note's name before it, by `embedMany`. `packages/service/src/meaning/passages.ts` · [AI SDK: embeddings](https://ai-sdk.dev/docs/ai-sdk-core/embeddings)
- They are `F32_BLOB` columns, sent as the bytes of 32-bit floats, compared by `vector_distance_cos` and scanned whole without an index: 6,000 passages take about 30 ms, and an exact scan misses none. `packages/db/src/drizzle-schema-vault.ts` · [Turso: AI and embeddings](https://docs.turso.tech/features/ai-and-embeddings), [Drizzle: custom types](https://orm.drizzle.team/docs/custom-types)
- The nearest passage of each note comes from `min` beside `group by`, where SQLite answers the other columns from the row that has the least. `packages/service/src/meaning/search-meaning.ts` · [SQLite: bare columns](https://www.sqlite.org/lang_select.html#bare_columns_in_an_aggregate_query)
- Results by words and by meaning are merged by rank, because their scores can't be compared. A file that holds the words only far apart comes last: a long note holds most words of any question. `packages/service/src/vault/best-of-both.ts` · [Reciprocal rank fusion](https://supabase.com/docs/guides/ai/hybrid-search#reciprocal-ranked-fusion-rrf)

## Writing

- A page is asked for as an object with a schema, and the site makes the Markdown: each sentence comes as plain words with the numbers of its notes, so one that names none is left out and nothing in it can load, link or run. The schema has no limits on numbers or lengths, which the provider doesn't take. `packages/service/src/topics/topic-page.ts` · [AI SDK: structured data](https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data), [Claude: structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
- The writing model is asked at the one company people are told about, because others run it too. `packages/service/src/meaning/model.ts` · [AI Gateway: provider options](https://vercel.com/docs/ai-gateway/models-and-providers/provider-options)
- Notes go to it as JSON in the prompt, apart from the instructions, which say that they are material. The words alone don't stop an instruction hidden in a saved page, so the site's own Markdown is what keeps one harmless. `packages/service/src/topics/write-topic.ts` · [Claude: prompt injections](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks)

- A workflow's step is a loop of tools with a deadline and a most of 20 turns. Its rules are in the `practices-workflows` skill. `packages/service/src/workflows/carry-out.ts` · [AI SDK: loop control](https://ai-sdk.dev/docs/agents/loop-control)

## Tests

- No test asks a real model. A stand-in answers the gateway's HTTP calls, and its embeddings say which words a text holds. Given tools, it makes the calls a test lined up. How near two real notes must be is judged by hand, against the real model. `packages/service/src/test-support/fake-model.test-utils.ts` · [AI SDK: gateway provider](https://ai-sdk.dev/providers/ai-sdk-providers/ai-gateway)
