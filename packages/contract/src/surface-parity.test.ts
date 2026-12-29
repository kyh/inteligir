import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { oc } from "@orpc/contract";

import { callsIn, parityProblems } from "./surface-parity.ts";

const CONTRACT = { overview: oc, x: { connect: oc } };

const EVERYTHING = ["overview", "x.connect"];

const NONE = { extras: {}, gaps: {} };

const REASON = "A reason long enough to read.";

describe("parityProblems", () => {
  it("says nothing of a surface that offers the whole contract", () => {
    assert.deepEqual(parityProblems(NONE, CONTRACT, EVERYTHING), []);
  });

  it("names a procedure the surface lacks, until a gap says why", () => {
    const explained = { extras: {}, gaps: { "x.connect": REASON } };

    assert.deepEqual(parityProblems(NONE, CONTRACT, ["overview"]), [
      "x.connect is in the contract and not here. Add it, or give the reason in gaps.",
    ]);
    assert.deepEqual(parityProblems(explained, CONTRACT, ["overview"]), []);
  });

  it("names what the surface does alone, until an extra says why", () => {
    const explained = { extras: { sign: REASON }, gaps: {} };

    assert.deepEqual(parityProblems(NONE, CONTRACT, [...EVERYTHING, "sign"]), [
      "sign is here and not in the contract. Declare a procedure for it, or give the reason in extras.",
    ]);
    assert.deepEqual(parityProblems(explained, CONTRACT, [...EVERYTHING, "sign"]), []);
  });

  it("names an exception that no longer holds, or gives no reason", () => {
    const stale = { extras: { sign: REASON }, gaps: { overview: "todo", "x.gone": REASON } };

    assert.deepEqual(parityProblems(stale, CONTRACT, EVERYTHING), [
      "overview is here now. Remove it from gaps.",
      "x.gone is no longer in the contract. Remove it from gaps.",
      "sign is no longer here. Remove it from extras.",
      "overview needs a real reason.",
    ]);
  });
});

it("finds what source calls, and not the cache keys it builds", () => {
  const source = `
    prefetch(orpc.vault.overview.queryOptions());
    useMutation(orpc.connections.x.connect.mutationOptions({}));
    await orpc.connections.tiktok.import.call({});
    queryClient.invalidateQueries({ queryKey: orpc.vault.key() });
    await authClient.oauth2.consent({});
    await authClient.$fetch("/sign-in/owner", {});
  `;

  assert.deepEqual(callsIn(source), [
    "vault.overview",
    "connections.x.connect",
    "connections.tiktok.import",
    "authClient oauth2.consent",
    "authClient /sign-in/owner",
  ]);
});
