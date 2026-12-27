import { walkProcedureContractsSync } from "@orpc/server";
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { v1Contract } from "./v1-contract.ts";
import { callsIn, parityProblems } from "../test-support/surface-parity.test-utils.ts";

const everything: string[] = [];

walkProcedureContractsSync(v1Contract, (_contract, path) => {
  everything.push(path.join("."));
});

const without = (left: string) => everything.filter((name) => name !== left);

const NONE = { extras: {}, gaps: {} };

const REASON = "A reason long enough to read.";

describe(parityProblems.name, () => {
  it("says nothing of a surface that offers the whole contract", () => {
    assert.deepStrictEqual(parityProblems(NONE, everything), []);
  });

  it("names a procedure the surface lacks, until a gap says why", () => {
    const offered = without("workspace.search");
    const explained = { extras: {}, gaps: { "workspace.search": REASON } };

    assert.deepStrictEqual(parityProblems(NONE, offered), [
      "workspace.search is in the contract and not here. Add it, or give the reason in gaps.",
    ]);
    assert.deepStrictEqual(parityProblems(explained, offered), []);
  });

  it("names what the surface does alone, until an extra says why", () => {
    const offered = [...everything, "authClient.signOut"];
    const explained = { extras: { "authClient.signOut": REASON }, gaps: {} };

    assert.deepStrictEqual(parityProblems(NONE, offered), [
      "authClient.signOut is here and not in the contract. Declare a procedure for it, or give the reason in extras.",
    ]);
    assert.deepStrictEqual(parityProblems(explained, offered), []);
  });

  it("names an exception that no longer holds, or gives no reason", () => {
    const stale = {
      extras: { "authClient.signOut": REASON },
      gaps: { "workspace.lists": REASON, "workspace.search": "todo" },
    };

    assert.deepStrictEqual(parityProblems(stale, everything), [
      "workspace.lists is no longer in the contract. Remove it from gaps.",
      "workspace.search is here now. Remove it from gaps.",
      "authClient.signOut is no longer here. Remove it from extras.",
      "workspace.search needs a real reason.",
    ]);
  });
});

it("finds what source calls, and not the cache keys it builds or the procedures it only names", () => {
  const source = `
    useQuery(orpc.workspace.routines.list.queryOptions({ staleTime: 1 }));
    useMutation(queries.workspace.files.organize.mutationOptions());
    queryClient.invalidateQueries({ queryKey: orpc.workspace.files.key() });
    queryClient.getQueryData(orpc.workspace.listing.scopes.queryKey());
    keep(workspace.files.purge);
    await wire.client.workspace.files
      .delete({ ids });
    await client.account.devices.revoke({ id });
    frame.workspace.open(id);
    await authClient.emailOtp.sendVerificationOtp({ email });
  `;

  assert.deepStrictEqual(callsIn(source).toSorted(), [
    "account.devices.revoke",
    "authClient.emailOtp.sendVerificationOtp",
    "workspace.files.delete",
    "workspace.files.organize",
    "workspace.routines.list",
  ]);
});
