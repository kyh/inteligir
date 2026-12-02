import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { sql } from "drizzle-orm";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { z } from "zod";

import { searchVectorOf } from "./search-vector.ts";
import type { SearchText } from "./search-vector.ts";

const text = (fields: Partial<SearchText>) =>
  ({
    body: "",
    headings: "",
    meta: "",
    title: "",
    ...fields,
  }) satisfies SearchText;

describe(searchVectorOf.name, () => {
  it("weighs each field's words, title first, and shadows every word with its stem", () => {
    assert.strictEqual(
      searchVectorOf(text({ body: "budget", headings: "Plans", meta: "q3", title: "Hiring" })),
      "'hiring':1A '~hire':1A 'plans':2B '~plan':2B 'q3':3C '~q3':3C 'budget':4 '~budget':4",
    );
  });

  it("keeps a word once, at its first 64 places, each weighed by its field", () => {
    const vector = searchVectorOf(
      text({ body: Array.from({ length: 100 }, () => "go").join(" ") }),
    );

    const [word] = vector.split(" ");
    assert.strictEqual(word?.split(",").length, 64);
    assert.strictEqual(
      searchVectorOf(text({ body: "run", title: "run" })),
      "'run':1A,2 '~run':1A,2",
    );
  });

  it("passes over a word too long to be a lexeme, and puts every word past the last place at it", () => {
    assert.strictEqual(
      searchVectorOf(text({ body: `${"x".repeat(257)} kept` })),
      "'kept':1 '~kept':1",
    );

    const late = searchVectorOf(
      text({ body: Array.from({ length: 16_400 }, (_, at) => `w${String(at)}`).join(" ") }),
    );

    assert.ok(late.includes("'w16382':16383"));
    assert.ok(late.includes("'w16399':16383"));
  });
});

const matchSchema = z.array(z.object({ hit: z.boolean() }));

const matches = async (vector: string, query: string) => {
  const [row] = matchSchema.parse(
    await db.execute(sql`select ${vector}::tsvector @@ ${query}::tsquery as hit`, "objects"),
  );

  return row?.hit ?? false;
};

dbSuite("a search vector in Postgres", () => {
  it("matches a typed prefix by the word, and a whole word by its stem", async () => {
    const vector = searchVectorOf(text({ body: "interviewing candidates for the budget" }));
    assert.strictEqual(await matches(vector, "'candid':*"), true);
    assert.strictEqual(await matches(vector, "'interviewer' | '~interview'"), true);
    assert.strictEqual(await matches(vector, "'budgeting' | '~budget'"), true);
    assert.strictEqual(await matches(vector, "'hire':*"), false);
  });

  it("ranks a title's hit ten times a body's", async () => {
    const ranks = z.array(z.object({ body: z.number(), title: z.number() }));

    const [row] = ranks.parse(
      await db.execute(
        sql`select ts_rank(${searchVectorOf(text({ title: "roadmap" }))}::tsvector, ${"'roadmap'"}::tsquery) as title,
          ts_rank(${searchVectorOf(text({ body: "roadmap" }))}::tsvector, ${"'roadmap'"}::tsquery) as body`,
        "objects",
      ),
    );

    assert.ok(Math.abs((row?.title ?? 0) / (row?.body ?? 1) - 10) < 0.005);
  });

  it("keeps a body far past the cap to its opening, within what Postgres stores", async () => {
    const words = Array.from({ length: 1_000_000 }, (_, at) => `w${String(at)}`);
    const body = words.join(" ");
    assert.ok(body.length > 6 * 1024 * 1024);
    const vector = searchVectorOf(text({ body, title: "Long read" }));
    assert.strictEqual(await matches(vector, "'long' & 'w0'"), true);
    assert.strictEqual(await matches(vector, `'${words.at(-1) ?? ""}'`), false);
  });
});
