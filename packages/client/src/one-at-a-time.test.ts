import { setImmediate } from "node:timers/promises";
import { deferred } from "@repo/contract/deferred";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { oneAtATime } from "./one-at-a-time.ts";

describe(oneAtATime.name, () => {
  it("runs one pass at a time, and exactly one more for every ask made while one ran", async () => {
    const holds = [deferred(), deferred()];
    const began: string[] = [];

    const pass = oneAtATime(async (asker: string) => {
      began.push(asker);
      await holds[began.length - 1]?.promise;
    });

    const asks = [pass("first"), pass("second"), pass("third"), pass("fourth")];
    assert.deepStrictEqual(began, ["first"]);
    holds[0]?.resolve();
    await waitFor(() => {
      assert.deepStrictEqual(began, ["first", "first"]);
    });
    holds[1]?.resolve();
    await Promise.all(asks);
    assert.strictEqual(began.length, 2);
  });

  it("starts over at the next ask after a pass that failed", async () => {
    let fails = true;
    let ran = 0;

    const pass = oneAtATime(async () => {
      ran += 1;

      if (fails) {
        throw new Error("the store would not open");
      }
    });

    await assert.rejects(pass(), /would not open/u);
    fails = false;
    await pass();
    assert.strictEqual(ran, 2);
  });
});

it("keeps a synchronous second request waiting for the same drain", async () => {
  const hold = deferred();
  let passes = 0;
  let finished = false;

  const pass = oneAtATime(async () => {
    passes += 1;

    if (passes === 1) {
      void follow();
    }

    await hold.promise;
  });

  const follow = async () => {
    await pass();
    finished = true;
  };

  const first = pass();
  await setImmediate();
  assert.strictEqual(finished, false);
  hold.resolve();
  await first;
  await setImmediate();
  assert.strictEqual(passes, 2);
  assert.strictEqual(finished, true);
});
