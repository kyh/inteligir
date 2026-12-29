import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { it } from "node:test";
import { contract } from "@repo/contract";
import { callsIn, parityProblems } from "@repo/contract/surface-parity";

const SIGN_IN = "The owner's own sign-in, on better-auth's route rather than the contract's.";

const EXCEPTIONS = {
  extras: {
    "authClient /sign-in/owner": SIGN_IN,
    "authClient oauth2.consent":
      "Where the owner lets an agent in. One that could allow itself would need no consent.",
    "authClient signOut": SIGN_IN,
  },
  gaps: {},
};

const files = await readdir(import.meta.dirname, { recursive: true });

const sources = await Promise.all(
  files
    .filter((file) => /(?<!\.test)\.tsx?$/u.test(file))
    .map(async (file) => await readFile(path.join(import.meta.dirname, file), "utf-8")),
);

it("has a button for everything the owner can do, or says why not", () => {
  assert.deepEqual(parityProblems(EXCEPTIONS, contract, sources.flatMap(callsIn)), []);
});
