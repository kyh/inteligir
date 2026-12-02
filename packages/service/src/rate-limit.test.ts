import { randomUUID } from "node:crypto";

import { rateLimit } from "@repo/db/auth-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import { eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { afterEach, it, mock } from "node:test";

import { holderRateKey, RATE_WINDOWS, spendHolderBudget } from "./rate-limit.ts";

const { max, windowMs } = RATE_WINDOWS.accountDelete;

const countOf = async (key: string) => {
  const [row] = await db
    .select({ count: rateLimit.count })
    .from(rateLimit)
    .where(eq(rateLimit.key, key));

  return row?.count;
};

const allowed = async (holderId: string) => {
  const spent = await spendHolderBudget("accountDelete", holderId);

  return spent.kind === "allowed";
};

const spendTimes = async (holderId: string, times: number) => {
  const spent = [];

  for (let spend = 0; spend < times; spend += 1) {
    spent.push(await allowed(holderId));
  }

  return spent;
};

afterEach(() => {
  mock.timers.reset();
});

dbSuite("a window", () => {
  it("admits exactly its max of spends made at once, the first of them racing to make the row", async () => {
    const holderId = randomUUID();
    const spends = 8 * max;

    const spent = await Promise.all(
      Array.from({ length: spends }, async () => await allowed(holderId)),
    );

    assert.strictEqual(spent.filter(Boolean).length, max);
    assert.strictEqual(await countOf(holderRateKey("accountDelete", holderId)), spends);
  });

  it("stays shut to its last millisecond, and opens afresh once it lapsed", async () => {
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    const opened = Date.now();
    const holderId = randomUUID();
    assert.deepStrictEqual(await spendTimes(holderId, max + 1), [
      ...Array.from({ length: max }, () => true),
      false,
    ]);

    mock.timers.setTime(opened + windowMs);
    assert.strictEqual(await allowed(holderId), false);

    mock.timers.setTime(opened + windowMs + 1);
    assert.deepStrictEqual(await spendTimes(holderId, max + 1), [
      ...Array.from({ length: max }, () => true),
      false,
    ]);
  });

  it("names the whole seconds until it opens, never fewer", async () => {
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    const opened = Date.now();
    const holderId = randomUUID();
    await spendTimes(holderId, max);

    assert.deepStrictEqual(await spendHolderBudget("accountDelete", holderId), {
      kind: "refused",
      retryAfterSeconds: windowMs / 1000 + 1,
    });
    mock.timers.setTime(opened + windowMs - 1500);
    assert.deepStrictEqual(await spendHolderBudget("accountDelete", holderId), {
      kind: "refused",
      retryAfterSeconds: 2,
    });
    mock.timers.setTime(opened + windowMs);
    assert.deepStrictEqual(await spendHolderBudget("accountDelete", holderId), {
      kind: "refused",
      retryAfterSeconds: 1,
    });
  });

  it("counts each holder apart", async () => {
    const spent = randomUUID();
    await spendTimes(spent, max + 1);

    assert.strictEqual(await allowed(randomUUID()), true);
  });
});
