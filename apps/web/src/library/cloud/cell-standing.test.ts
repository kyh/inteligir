import { createORPCErrorFromJson } from "@orpc/client";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { cellStanding } from "./cell-standing.ts";

const refused = (code: string) =>
  createORPCErrorFromJson({ code, data: undefined, defined: true, message: code });

const NOT_FOUND = refused("NOT_FOUND");
const OFFLINE = new TypeError("Failed to fetch");

describe("where a read of the cell stands", () => {
  it("is its answer once it has one, however the read stands since", () => {
    assert.deepStrictEqual(cellStanding({ data: 3, error: OFFLINE, fetchStatus: "paused" }), {
      data: 3,
      kind: "answered",
    });
  });

  it("needs a connection while it waits for one, whatever an earlier try met", () => {
    assert.deepStrictEqual(cellStanding({ data: undefined, error: null, fetchStatus: "paused" }), {
      kind: "needs-connection",
    });
    assert.deepStrictEqual(
      cellStanding({ data: undefined, error: NOT_FOUND, fetchStatus: "paused" }),
      { kind: "needs-connection" },
    );
  });

  it("tells a thing the cell does not hold from a call that failed", () => {
    assert.deepStrictEqual(
      cellStanding({ data: undefined, error: NOT_FOUND, fetchStatus: "idle" }),
      {
        error: NOT_FOUND,
        kind: "missing",
      },
    );
    assert.deepStrictEqual(cellStanding({ data: undefined, error: OFFLINE, fetchStatus: "idle" }), {
      error: OFFLINE,
      kind: "unreachable",
    });
    const refusal = refused("FORBIDDEN");
    assert.deepStrictEqual(cellStanding({ data: undefined, error: refusal, fetchStatus: "idle" }), {
      error: refusal,
      kind: "unreachable",
    });
  });

  it("is asked while nothing has answered", () => {
    assert.deepStrictEqual(
      cellStanding({ data: undefined, error: null, fetchStatus: "fetching" }),
      {
        kind: "loading",
      },
    );
  });
});
