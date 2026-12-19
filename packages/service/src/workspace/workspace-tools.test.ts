import { isWorkspaceToolName, WORKSPACE_TOOLS } from "@repo/contract/workspace/agent-tools";
import assert from "node:assert/strict";
import { it } from "node:test";
import { z } from "zod";

import { TAGGED_ROWS } from "./workspace-tools.ts";

const EXPLICIT_HINTS = z.union([
  z.object({ openWorldHint: z.boolean(), readOnlyHint: z.literal(true), title: z.string() }),
  z.object({ destructiveHint: z.boolean(), openWorldHint: z.boolean(), title: z.string() }),
]);

const DESCRIPTION_MAX = 4096;

it("states every hint and a description a client loads whole", () => {
  for (const { path, tool } of TAGGED_ROWS) {
    assert.strictEqual(EXPLICIT_HINTS.safeParse(tool.annotations).success, true, path.join("."));
    assert.strictEqual(tool.annotations?.title, tool.title);
    assert.ok((tool.description?.length ?? 0) > 0);
    assert.ok((tool.description?.length ?? 0) <= DESCRIPTION_MAX);
  }
});

it("tags each of the contract's tool names once, read-only as its table says", () => {
  const named = TAGGED_ROWS.flatMap(({ tool }) =>
    tool.name !== undefined && isWorkspaceToolName(tool.name)
      ? [{ name: tool.name, readOnly: tool.annotations?.readOnlyHint === true }]
      : [],
  );

  assert.deepStrictEqual(
    named.map(({ name }) => name).toSorted(),
    Object.keys(WORKSPACE_TOOLS).toSorted(),
  );

  for (const { name, readOnly } of named) {
    assert.strictEqual(readOnly, WORKSPACE_TOOLS[name] === "read", name);
  }
});

it("tags the guide and the filing rules' read as the tools beyond the table, the connector's alone", () => {
  const beyond = TAGGED_ROWS.filter(
    ({ tool }) => tool.name === undefined || !isWorkspaceToolName(tool.name),
  );

  assert.deepStrictEqual(
    beyond.map(({ path, tool }) => [path.join("."), tool.name]),
    [
      ["agent.rules", "read_filing_rules"],
      ["guide", "read_guide"],
    ],
  );
});
