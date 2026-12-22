import { randomUUID } from "node:crypto";

import { rateLimit } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";
import { setSuiteEnv } from "./test-support/env.ts";

setSuiteEnv({ RATE_LIMIT_DISABLED: "true" });

const { holderRateKey, RATE_WINDOWS, spendHolderBudget } = await import("./rate-limit.ts");

const { max } = RATE_WINDOWS.accountDelete;

dbSuite("a window while RATE_LIMIT_DISABLED is true", () => {
  it("counts nothing", async () => {
    const holderId = randomUUID();

    for (let spend = 0; spend <= max; spend += 1) {
      assert.deepStrictEqual(await spendHolderBudget("accountDelete", holderId), {
        kind: "allowed",
      });
    }

    const rows = await db
      .select()
      .from(rateLimit)
      .where(eq(rateLimit.key, holderRateKey("accountDelete", holderId)));

    assert.deepStrictEqual(rows, []);
  });
});
