import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { call, ORPCError, os } from "@orpc/server";
import { z } from "zod";

import { guideErrors, toolError } from "./connector-guidance.ts";

const find = os.input(z.object({ id: z.string().min(3) })).handler(({ input }) => {
  if (input.id === "full") {
    throw new ORPCError("QUOTA", { data: { bytesCap: 10, bytesUsed: 10 } });
  }

  if (input.id === "held") {
    throw toolError("CONFLICT", "Item held is locked.", "Call unlock_item first.");
  }

  if (input.id === "boom") {
    throw new Error("connection string postgres://secret@db");
  }

  throw new ORPCError("NOT_FOUND", { message: "That isn't in the workspace." });
});

const refusal = z.object({
  code: z.string(),
  data: z.looseObject({ bytesCap: z.number().optional(), guidance: z.string() }),
  message: z.string(),
});

const refusalOf = async (id: string) => {
  try {
    await call(find, { id }, { interceptors: [guideErrors] });
  } catch (error) {
    assert.ok(error instanceof ORPCError);

    return refusal.parse(error.toJSON());
  }

  throw new Error(`find ${id} answered`);
};

describe("guideErrors", () => {
  it("keeps the guidance a handler gave", async () => {
    const refused = await refusalOf("held");

    assert.equal(refused.code, "CONFLICT");
    assert.equal(refused.data.guidance, "Call unlock_item first.");
  });

  it("gives a workspace refusal its code's guidance and keeps its data", async () => {
    const refused = await refusalOf("full");

    assert.match(refused.data.guidance, /workspace is full/u);
    assert.equal(refused.data.bytesCap, 10);
  });

  it("points a missing item at search_workspace", async () => {
    const refused = await refusalOf("gone");

    assert.equal(refused.message, "That isn't in the workspace.");
    assert.match(refused.data.guidance, /search_workspace or list_items/u);
  });

  it("names each field a validation failure rejected", async () => {
    const refused = await refusalOf("ab");

    assert.match(refused.data.guidance, /^Fix id \(.+\), then call again\.$/u);
  });

  it("turns a plain error into an internal error that leaks nothing", async () => {
    const refused = await refusalOf("boom");

    assert.equal(refused.code, "INTERNAL_SERVER_ERROR");
    assert.doesNotMatch(JSON.stringify(refused), /secret/u);
    assert.match(refused.data.guidance, /Retry once/u);
  });
});
