import { createORPCErrorFromJson } from "@orpc/client";
import { deferred } from "@repo/contract/deferred";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";
import { keepPreviousData, onlineManager, QueryObserver } from "@tanstack/react-query";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readStatus } from "./read-status.ts";
import { createPageQueryClient } from "./v1.ts";

const refused = (code: string) =>
  createORPCErrorFromJson({ code, data: undefined, defined: true, message: code });

const NOT_FOUND = refused("NOT_FOUND");
const OFFLINE = new TypeError("Failed to fetch");

const own = { isPlaceholderData: false } as const;

describe("where a read of the workspace stands", () => {
  it("is its answer once it has one, however the read stands since", () => {
    assert.deepStrictEqual(readStatus({ ...own, data: 3, error: OFFLINE, fetchStatus: "paused" }), {
      data: 3,
      kind: "answered",
      lent: false,
    });
  });

  it("needs a connection while it waits for one, whatever an earlier try met", () => {
    assert.deepStrictEqual(
      readStatus({ ...own, data: undefined, error: null, fetchStatus: "paused" }),
      { kind: "needs-connection" },
    );
    assert.deepStrictEqual(
      readStatus({ ...own, data: undefined, error: NOT_FOUND, fetchStatus: "paused" }),
      { kind: "needs-connection" },
    );
  });

  it("tells a thing the workspace does not hold from a call that failed", () => {
    assert.deepStrictEqual(
      readStatus({ ...own, data: undefined, error: NOT_FOUND, fetchStatus: "idle" }),
      { error: NOT_FOUND, kind: "missing" },
    );
    assert.deepStrictEqual(
      readStatus({ ...own, data: undefined, error: OFFLINE, fetchStatus: "idle" }),
      { error: OFFLINE, kind: "unreachable" },
    );
    const refusal = refused("FORBIDDEN");
    assert.deepStrictEqual(
      readStatus({ ...own, data: undefined, error: refusal, fetchStatus: "idle" }),
      { error: refusal, kind: "unreachable" },
    );
  });

  it("is asked while nothing has answered", () => {
    assert.deepStrictEqual(
      readStatus({ ...own, data: undefined, error: null, fetchStatus: "fetching" }),
      { kind: "loading" },
    );
  });
});

const reads = (key: string, answer: Promise<string>) => ({
  placeholderData: keepPreviousData,
  queryFn: async () => await answer,
  queryKey: [key],
});

const watched = async () => {
  const observer = new QueryObserver(
    createPageQueryClient(),
    reads("left", Promise.resolve("left")),
  );

  const unwatch = observer.subscribe(() => {});
  await waitFor(() => {
    assert.strictEqual(observer.getCurrentResult().data, "left");
  });

  return { observer, unwatch };
};

describe("a read that keeps the answer of the one before it", () => {
  const never = deferred<string>().promise;

  it("lends that answer while its own is asked", async () => {
    const { observer, unwatch } = await watched();
    observer.setOptions(reads("pressed", never));
    const status = readStatus(observer.getCurrentResult());
    unwatch();
    assert.deepStrictEqual(status, { data: "left", kind: "answered", lent: true });
  });

  it("needs a connection while its own waits for one, the other's never its answer", async () => {
    const { observer, unwatch } = await watched();
    onlineManager.setOnline(false);
    observer.setOptions(reads("pressed", never));
    const status = readStatus(observer.getCurrentResult());
    onlineManager.setOnline(true);
    unwatch();
    assert.deepStrictEqual(status, { kind: "needs-connection" });
  });
});
