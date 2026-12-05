import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import { serveCron, serveCronSteps } from "./cron.ts";

const call = (authorization?: string) =>
  new Request("http://localhost/api/cron/agent", {
    headers: authorization === undefined ? {} : { authorization },
  });

const run = async () => await Promise.resolve({ ran: true });

describe("a scheduled job's route", () => {
  it("runs for the scheduled job's bearer alone", async () => {
    const ran = await serveCron(call("Bearer s3cret"), "s3cret", run);
    assert.strictEqual(ran.status, 200);
    assert.deepStrictEqual(await ran.json(), { ran: true });

    for (const refused of [
      await serveCron(call(), "s3cret", run),
      await serveCron(call("Bearer guess"), "s3cret", run),
      await serveCron(call("Bearer "), "", run),
      await serveCron(call("Bearer undefined"), undefined, run),
    ]) {
      assert.strictEqual(refused.status, 401);
    }
  });

  it("runs every step in turn and names each one's count", async () => {
    const order: string[] = [];

    const step = (name: string, count: number) => ({
      name,
      run: async () => {
        order.push(name);

        return await Promise.resolve(count);
      },
    });

    const ran = await serveCronSteps(call("Bearer s3cret"), "s3cret", [
      step("pruned", 3),
      step("asked", 0),
    ]);

    assert.strictEqual(ran.status, 200);
    assert.deepStrictEqual(await ran.json(), {
      asked: { count: 0, ok: true },
      pruned: { count: 3, ok: true },
    });
    assert.deepStrictEqual(order, ["pruned", "asked"]);
  });

  it("runs the steps after one that threw, logs it by name and answers 500", async () => {
    const logged = mock.method(console, "error");

    try {
      const ran = await serveCronSteps(call("Bearer s3cret"), "s3cret", [
        { name: "swept", run: async () => await Promise.reject(new Error("store down")) },
        { name: "asked", run: async () => await Promise.resolve(2) },
      ]);

      assert.strictEqual(ran.status, 500);
      assert.deepStrictEqual(await ran.json(), {
        asked: { count: 2, ok: true },
        swept: { ok: false },
      });
      assert.strictEqual(logged.mock.callCount(), 1);
      assert.partialDeepStrictEqual(logged.mock.calls[0]?.arguments[0], {
        event: "cron-step-failed",
        message: "store down",
        step: "swept",
      });
    } finally {
      logged.mock.restore();
    }
  });

  it("runs no step for a call without the bearer", async () => {
    let ran = 0;

    const refused = await serveCronSteps(call("Bearer guess"), "s3cret", [
      {
        name: "pruned",
        run: async () => {
          ran += 1;

          return await Promise.resolve(1);
        },
      },
    ]);

    assert.strictEqual(refused.status, 401);
    assert.strictEqual(ran, 0);
  });
});
