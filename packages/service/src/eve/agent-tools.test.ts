import { randomUUID } from "node:crypto";

import { WORKSPACE_TOOLS } from "@repo/contract/workspace/agent-tools";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { WorkspaceToolName } from "@repo/contract/workspace/agent-tools";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";
import { z } from "zod";

import type { WorkspacePrincipal } from "../workspace/workspace-principal.ts";
import { makeAccount } from "../test-support/workspace.fixture.ts";
import { AGENT_TOOLS, agentOpId, callAgentTool } from "./agent-tools.ts";

const toolNamed = (name: WorkspaceToolName) => {
  const tool = AGENT_TOOLS.find((each) => each.name === name);

  if (tool === undefined) {
    throw new Error(`the agent has no ${name} tool`);
  }

  return tool;
};

it("calls the workspace's tools its rows route, by name, each written without an op id", () => {
  const names = AGENT_TOOLS.map(({ name }) => name);
  assert.deepStrictEqual(names, names.toSorted());
  assert.strictEqual(
    names.every((name) => Object.hasOwn(WORKSPACE_TOOLS, name)),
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

dbSuite("a workspace tool the agent calls", () => {
  it("tells it a new note nests too deep, not that it is too large", async () => {
    const accountId = await makeAccount();

    const turn: WorkspacePrincipal = {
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
        text: "That new text nests deeper than a file holds. Nest its lists and quotes fewer levels deep.",
      },
    );
  });
});

type ToolInput = Readonly<Record<string, JsonValue>>;

const agentTurn = async () => {
  const accountId = await makeAccount();

  const principal: WorkspacePrincipal = {
    accountId,
    actor: { kind: "agent", threadId: randomUUID(), turn: 1 },
  };

  let calls = 0;

  const run = async (name: WorkspaceToolName, input: ToolInput) => {
    calls += 1;

    const outcome = await callAgentTool({ principal }, toolNamed(name), {
      callId: `call_${String(calls)}`,
      eveSessionId: "sess_parity",
      input,
    });

    assert.strictEqual(outcome.kind, "ran", `${name}: ${outcome.text}`);

    return z.json().parse(JSON.parse(outcome.text));
  };

  return { run };
};

const idOf = (answer: JsonValue) =>
  z.object({ file: z.object({ id: z.string() }) }).parse(answer).file.id;

dbSuite("the agent reaches what the workspace's screens do", () => {
  it("makes a folder with a board view, and sets the values its notes hold, in one batch", async () => {
    const { run } = await agentTurn();
    const folderId = idOf(await run("create_folder", { title: "Reading" }));

    await run("save_property", {
      name: "Stage",
      property: {
        name: "Stage",
        options: [
          { color: "gray", name: "Next" },
          { color: "green", name: "Read" },
        ],
        type: "select",
      },
    });
    await run("save_view", {
      view: {
        groupBy: { property: "Stage" },
        layout: "board",
        name: "Board",
        source: { folderId, kind: "folder" },
      },
    });

    const first = idOf(await run("create_note", { markdown: "One", parent: { id: folderId } }));
    const second = idOf(await run("create_note", { markdown: "Two", parent: { id: folderId } }));

    await run("organize_files", {
      ids: [first, second],
      properties: { Owner: "Ana", Stage: "Next" },
    });
    await run("organize_files", { ids: [first], properties: { Owner: null, Stage: "Read" } });

    const read = z
      .object({ fields: z.object({ properties: z.record(z.string(), z.json()) }) })
      .parse(await run("read_file", { id: first, responseFormat: "detailed" }));

    assert.deepStrictEqual(read.fields.properties, { Stage: "Read" });

    const properties = z
      .object({ properties: z.array(z.object({ name: z.string(), type: z.string() })) })
      .parse(await run("list_properties", {}));

    assert.deepStrictEqual(
      properties.properties.map(({ name, type }) => `${name} ${type}`),
      ["Stage select", "Owner text"],
    );
  });

  it("lists Deleted, restores from it and deletes forever only what is there", async () => {
    const { run } = await agentTurn();
    const kept = idOf(await run("create_note", { markdown: "Kept", title: "Kept" }));
    const gone = idOf(await run("create_note", { markdown: "Gone", title: "Gone" }));
    await run("delete_files", { ids: [kept, gone] });

    const listed = z
      .object({ files: z.array(z.object({ id: z.string() })) })
      .parse(await run("list_files", { deleted: true }));

    assert.deepStrictEqual(listed.files.map(({ id }) => id).toSorted(), [gone, kept].toSorted());

    assert.partialDeepStrictEqual(await run("restore_files", { ids: [kept] }), {
      restored: [kept],
    });
    assert.deepStrictEqual(await run("purge_files", { ids: [kept, gone] }), {
      missing: [kept],
      purged: [gone],
    });

    const live = z
      .object({ files: z.array(z.object({ id: z.string() })) })
      .parse(await run("list_files", {}));

    assert.deepStrictEqual(
      live.files.map(({ id }) => id),
      [kept],
    );
  });

  it("saves, replaces and deletes a view, read back with the folders and tags", async () => {
    const { run } = await agentTurn();

    const saved = z.object({ id: z.string() }).parse(
      await run("save_view", {
        view: {
          filter: {
            match: "all",
            rules: [{ on: { field: "saved" }, op: "on_or_after", value: "one_week_ago" }],
          },
          layout: "table",
          name: "This week",
          source: { kind: "all" },
        },
      }),
    );

    await run("save_view", {
      view: { id: saved.id, layout: "board", name: "Inbox", source: { kind: "all" } },
    });

    const viewsOf = async () =>
      z
        .object({ views: z.array(z.object({ id: z.string(), name: z.string() })) })
        .parse(await run("list_folders", {}))
        .views.map(({ id, name }) => `${name} ${id}`);

    assert.deepStrictEqual(await viewsOf(), [`Inbox ${saved.id}`]);
    await run("delete_view", { id: saved.id });
    assert.deepStrictEqual(await viewsOf(), []);
  });

  it("reads the files a view shows, in its groups, a page at a time", async () => {
    const { run } = await agentTurn();
    const folderId = idOf(await run("create_folder", { title: "Tasks" }));

    for (const [title, points] of [
      ["Small", 1],
      ["Large", 8],
      ["Middling", 5],
    ] as const) {
      const id = idOf(
        await run("create_note", { markdown: title, parent: { id: folderId }, title }),
      );

      await run("organize_files", {
        ids: [id],
        properties: { Points: points, Stage: points > 5 ? "Later" : "Now" },
      });
    }

    const saved = z.object({ id: z.string() }).parse(
      await run("save_view", {
        view: {
          computed: [{ formula: 'prop("Points") * 2', kind: "formula", name: "Double" }],
          filter: {
            match: "all",
            rules: [{ on: { property: "Points" }, op: "greater_than", value: 1 }],
          },
          groupBy: { property: "Stage" },
          layout: "table",
          name: "Big ones",
          source: { folderId, kind: "folder" },
        },
      }),
    );

    const first = await run("read_view", { id: saved.id, limit: 1 });

    assert.partialDeepStrictEqual(first, {
      cursor: 1,
      files: [{ computed: { Double: 16 }, group: "Later", title: "Large" }],
      name: "Big ones",
      truncated: false,
    });
    assert.partialDeepStrictEqual(await run("read_view", { cursor: 1, id: saved.id }), {
      cursor: null,
      files: [{ computed: { Double: 10 }, group: "Now", title: "Middling" }],
    });
  });

  it("reads a note's earlier version without changing the note", async () => {
    const { run } = await agentTurn();
    const id = idOf(await run("create_note", { markdown: "First draft." }));
    await run("edit_file", { edits: [{ newText: "Second.", oldText: "First draft." }], id });

    const { versions } = z
      .object({ versions: z.array(z.object({ savedAt: z.number() })) })
      .parse(await run("list_versions", { id }));

    const savedAt = versions[0]?.savedAt ?? 0;

    assert.partialDeepStrictEqual(await run("read_version", { id, savedAt }), {
      savedAt,
      view: { total: 1 },
    });
    assert.match(JSON.stringify(await run("read_version", { id, savedAt })), /First draft\./u);
    assert.match(JSON.stringify(await run("read_file", { id })), /Second\./u);
  });

  it("runs a routine once and hears whether it started", async () => {
    const { run } = await agentTurn();

    const { id } = z.object({ id: z.string() }).parse(
      await run("save_routine", {
        instruction: "Sum up the day.",
        name: "Daily",
        timeZone: "UTC",
        when: { days: [1], kind: "daily", time: "09:00" },
      }),
    );

    assert.partialDeepStrictEqual(await run("run_routine", { id }), { trigger: "manual" });
  });

  it("rewrites the filing rules", async () => {
    const { run } = await agentTurn();
    assert.deepStrictEqual(await run("set_filing_rules", { rules: "Recipes go in Cooking." }), {
      rules: "Recipes go in Cooking.",
    });
  });
});

dbSuite("the agent brings in many links at once", () => {
  it("saves new links, answers one held, and names one it could not file", async () => {
    const { run } = await agentTurn();

    const { file } = z
      .object({ file: z.object({ id: z.string() }) })
      .parse(await run("save_link", { url: "https://held.test/a" }));

    const answer = z
      .object({
        refused: z.array(z.object({ reason: z.string(), url: z.string() })),
        saved: z.array(z.object({ created: z.boolean(), id: z.string(), url: z.string() })),
      })
      .parse(
        await run("save_links", {
          links: [
            { savedAt: 1_700_000_000_000, url: "https://new.test/1" },
            { url: "https://held.test/a" },
            { parent: { id: randomUUID() }, url: "https://new.test/2" },
          ],
        }),
      );

    assert.deepStrictEqual(
      answer.saved.map(({ created, url }) => `${url} ${String(created)}`),
      ["https://new.test/1 true", "https://held.test/a false"],
    );
    assert.strictEqual(answer.saved[1]?.id, file.id);
    assert.deepStrictEqual(answer.refused, [
      { reason: "that parent is not in the workspace", url: "https://new.test/2" },
    ]);
  });
});
