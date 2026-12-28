import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { call, ORPCError, os } from "@orpc/server";
import { z } from "zod";

import { guideErrors } from "./connector-guidance.ts";

const find = os.input(z.object({ id: z.string().min(3) })).handler(({ input }) => {
  if (input.id === "boom") {
    throw new Error("connection string postgres://secret@db");
  }

  throw new ORPCError("UNPROCESSABLE_CONTENT", { message: "The note changed." });
});

const refusal = z.object({
  code: z.string(),
  data: z.looseObject({ guidance: z.string() }),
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
  it("keeps what the vault said, and adds what to do about it", async () => {
    const refused = await refusalOf("gone");

    assert.equal(refused.message, "The note changed.");
    assert.match(refused.data.guidance, /call read_note/u);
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
