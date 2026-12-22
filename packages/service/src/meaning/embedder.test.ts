import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { APICallError } from "ai";

import { embedApart, embedWhile } from "./embedder.ts";

const answered = (statusCode: number) =>
  new APICallError({
    message: `answered ${String(statusCode)}`,
    requestBodyValues: {},
    statusCode,
    url: "https://gateway.test/v1/embeddings",
  });

const model = (refuses: (value: string) => boolean) => {
  const calls: string[][] = [];

  const embedBatch = async (values: readonly string[]) => {
    calls.push([...values]);

    if (values.some(refuses)) {
      throw answered(400);
    }

    return await Promise.resolve(values.map((value) => [value.length]));
  };

  return { calls, embedBatch };
};

describe("an embedding of texts the model may refuse", () => {
  it("is one call when the model takes the whole batch", async () => {
    const { calls, embedBatch } = model(() => false);

    assert.deepStrictEqual(await embedApart(["a", "bb"], embedBatch), [[1], [2]]);
    assert.strictEqual(calls.length, 1);
  });

  it("embeds the rest of a refused batch and shortens a refused text until it passes", async () => {
    const { embedBatch } = model((value) => value.length > 1000);

    assert.deepStrictEqual(await embedApart(["short", "x".repeat(4000)], embedBatch), [
      [5],
      [1000],
    ]);
  });

  it("leaves a text out that no prefix of passes, and no other", async () => {
    const { calls, embedBatch } = model((value) => value.startsWith("poison"));

    assert.deepStrictEqual(await embedApart(["poison".repeat(1000), "fine"], embedBatch), [
      null,
      [4],
    ]);
    assert.ok(calls.length <= 8);
  });

  it("throws any other failure at once, without asking text by text", async () => {
    for (const statusCode of [401, 429, 500]) {
      let calls = 0;

      const failing = async () => {
        calls += 1;

        return await Promise.reject(answered(statusCode));
      };

      await assert.rejects(embedApart(["a", "b"], failing), APICallError);
      assert.strictEqual(calls, 1);
    }
  });
});

describe("an embedding that may be called off", () => {
  it("sends nothing once it is, even partway through a refused batch", async () => {
    const { calls, embedBatch } = model((value) => value.startsWith("poison"));
    const allowed = async () => await Promise.resolve(calls.length < 2);

    assert.strictEqual(await embedWhile(allowed, ["fine", "poison", "last"], embedBatch), null);
    assert.deepStrictEqual(calls, [["fine", "poison", "last"], ["fine"]]);
  });
});
