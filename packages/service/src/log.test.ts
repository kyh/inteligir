import assert from "node:assert/strict";
import { it } from "node:test";
import { DrizzleQueryError } from "drizzle-orm";

import { errorFields } from "./log.ts";

it("names a failed query and its cause, and never its parameters", () => {
  const failed = new DrizzleQueryError(
    "insert into site values ($1)",
    ["the secret"],
    new Error("boom"),
  );

  assert.partialDeepStrictEqual(errorFields(failed), {
    causes: ["Error: boom"],
    message: "Failed query: insert into site values ($1)",
  });

  assert.doesNotMatch(JSON.stringify(errorFields(failed)), /the secret/u);
});
