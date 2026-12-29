import assert from "node:assert/strict";
import { it } from "node:test";
import { ProcedureContract } from "@orpc/contract";
import { getMcpToolMeta } from "@orpc/mcp";
import { walkProcedureContractsSync } from "@orpc/server";
import { contract } from "@repo/contract";
import { parityProblems } from "@repo/contract/surface-parity";
import { vaultToolsContract } from "@repo/contract/vault/tools-contract";

import { vaultToolsRouter } from "./vault-tools.ts";

const tools: string[] = [];

walkProcedureContractsSync(vaultToolsRouter, (row, path) => {
  if (row instanceof ProcedureContract && getMcpToolMeta(row)?.name !== undefined) {
    tools.push(path.join("."));
  }
});

const ACCESS = "An agent let into the vault must not widen its own access, or take another's away.";

const ACCOUNT = "The owner's account elsewhere: only they let the site into it, or take it out.";

const IN_OBSIDIAN = "The owner does this in Obsidian, and the site has no editor.";

it("makes a tool of every call an agent has: one without a tag is never offered", () => {
  assert.deepEqual(parityProblems({ extras: {}, gaps: {} }, vaultToolsContract, tools), []);
});

it("gives an agent what the owner has on the dashboard, or says why not", () => {
  const exceptions = {
    extras: {
      "vault.notes.create": IN_OBSIDIAN,
      "vault.notes.delete": IN_OBSIDIAN,
      "vault.notes.edit": IN_OBSIDIAN,
      "vault.notes.list": IN_OBSIDIAN,
      "vault.notes.move": IN_OBSIDIAN,
      "vault.notes.read": IN_OBSIDIAN,
      "vault.notes.search": IN_OBSIDIAN,
      "vault.syncStatus": "The part of vault.overview an agent may see: devices, and no keys.",
    },
    gaps: {
      "connections.overview": ACCOUNT,
      "connections.sync": "It runs every hour by itself, and what it saves is there to read.",
      "connections.tiktok.import": "It reads a data file on the owner's computer.",
      "connections.x.connect": ACCOUNT,
      "connections.x.disconnect": ACCOUNT,
      "vault.assistants.disconnect": ACCESS,
      "vault.keys.create": ACCESS,
      "vault.keys.delete": ACCESS,
      "vault.overview": "It lists the keys and who is connected. syncStatus answers the rest.",
      "vault.remove": "It deletes the site's whole copy and disconnects every device.",
    },
  };

  assert.deepEqual(
    parityProblems(
      exceptions,
      contract,
      tools.map((tool) => `vault.${tool}`),
    ),
    [],
  );
});
