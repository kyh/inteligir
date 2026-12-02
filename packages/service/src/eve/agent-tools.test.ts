import { randomUUID } from "node:crypto";

import { LIBRARY_TOOLS } from "@repo/contract/library/agent-tools";
import type { LibraryToolName } from "@repo/contract/library/agent-tools";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import type { LibraryPrincipal } from "../library/library-principal.ts";
import { makeAccount } from "../test-support/library.fixture.ts";
import { AGENT_TOOLS, agentOpId, callAgentTool } from "./agent-tools.ts";

const toolNamed = (name: LibraryToolName) => {
  const tool = AGENT_TOOLS.find((each) => each.name === name);

  if (tool === undefined) {
    throw new Error(`the agent has no ${name} tool`);
  }

  return tool;
};

it("calls the library's tools its rows route, by name, each written without an op id", () => {
  const names = AGENT_TOOLS.map(({ name }) => name);
  assert.deepStrictEqual(names, names.toSorted());
  assert.strictEqual(
    names.every((name) => Object.hasOwn(LIBRARY_TOOLS, name)),
    true,
  );
  assert.ok(names.includes("create_note"));
  assert.ok(!new Set<string>(names).has("read_guide"));

  for (const tool of AGENT_TOOLS) {
    assert.ok(!JSON.stringify(tool.input).includes('"opId"'), tool.name);
    assert.partialDeepStrictEqual(tool.input, { type: "object" });
  }

  assert.partialDeepStrictEqual(
    AGENT_TOOLS.find(({ name }) => name === "create_note"),
    {
      input: { required: ["markdown"] },
      writes: true,
    },
  );
});

it("keeps one op id for a call however often its step runs, and another for any other call", () => {
  const opId = agentOpId("sess_A", "call_1");
  assert.match(opId, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u);
  assert.strictEqual(agentOpId("sess_A", "call_1"), opId);
  assert.notStrictEqual(agentOpId("sess_B", "call_1"), opId);
});

dbSuite("a library tool the agent calls", () => {
  it("tells it a new note nests too deep, not that it is too large", async () => {
    const accountId = await makeAccount();

    const turn: LibraryPrincipal = {
      accountId,
      actor: { kind: "agent", threadId: randomUUID(), turn: 1 },
    };

    assert.deepStrictEqual(
      await callAgentTool({ principal: turn }, toolNamed("create_note"), {
        callId: "call_1",
        eveSessionId: "sess_A",
        input: { markdown: `${"> ".repeat(400)}too deep` },
      }),
      {
        kind: "failed",
        text: "That new text nests deeper than an item holds. Nest its lists and quotes fewer levels deep.",
      },
    );
  });
});
