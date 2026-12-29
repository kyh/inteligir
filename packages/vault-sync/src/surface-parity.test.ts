import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { it } from "node:test";
import { parityProblems } from "@repo/contract/surface-parity";
import { deviceContract } from "@repo/contract/vault/device-contract";

const EXCEPTIONS = {
  extras: {},
  gaps: { about: "The plugin asks it as a device connects (apps/obsidian), before any sync." },
};

const source = await readFile(path.join(import.meta.dirname, "device-sync.ts"), "utf-8");

it("syncs with everything a device can ask of the site, or says why not", () => {
  const asked = [...source.matchAll(/\bsite\.(?<call>\w+)\(/gu)].map(
    ({ groups }) => groups?.call ?? "",
  );

  assert.deepEqual(parityProblems(EXCEPTIONS, deviceContract, asked), []);
});
