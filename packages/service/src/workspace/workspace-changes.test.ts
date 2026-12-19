import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { noteFixture, paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { deleteAgentThread, sendToAgent } from "../agent/agent-sessions.ts";
import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import { createFolder, personalWorkspace, seedItem } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";

const SAVED_AT = 1_700_000_000_000;

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const note = async (workspace: Workspace, text: string) => {
  const id = mintWorkspaceId(Date.now());
  const blocks: BodyBlock[] = [{ block: paragraph(`${id}-0`, text), section: "note" }];
  await workspace.items.create({
    blocks,
    parentId: null,
    id,
    savedAt: SAVED_AT,
    title: text,
  });

  return id;
};

const seqOf = async (workspace: Workspace, id: string) => {
  const { seq } = await workspace.items.row({ id });

  return seq;
};

dbSuite("what moved in the workspace after a head", () => {
  it("learns the head alone on the first ask, and names nothing at the head", async () => {
    const { workspace } = await personalWorkspace();
    assert.deepStrictEqual(await workspace.changes({}), { head: 0, moved: null });
    await note(workspace, "First.");

    const { head } = await workspace.changes({});
    assert.ok(head > 0);
    assert.deepStrictEqual(await workspace.changes({ after: head }), { head, moved: null });
  });

  it("names each item stamped past the head at its sequence, a purged one too, and a folder that moved", async () => {
    const { workspace } = await personalWorkspace();
    const kept = await note(workspace, "Kept.");
    const gone = await note(workspace, "Gone.");
    const { head } = await workspace.changes({});

    await workspace.items.organize({ ids: [kept], title: "Kept still" });
    await workspace.items.delete({ ids: [gone] });
    await workspace.items.purge({ ids: [gone] });
    const after = await workspace.changes({ after: head });
    assert.deepStrictEqual(after.moved, {
      items: [
        { id: kept, seq: await seqOf(workspace, kept) },
        { id: gone, seq: after.head },
      ],
      threads: [],
      tree: true,
    });

    const reading = await createFolder(workspace, "Reading");
    const folders = await workspace.changes({ after: after.head });
    assert.deepStrictEqual(folders.moved, {
      items: [{ id: reading, seq: folders.head }],
      threads: [],
      tree: true,
    });
  });

  it("names a thread as it starts running, idles and is deleted, each by the next ask, as its list shows it, the delete once its session ended too", async () => {
    const platform = createFakeAgentPlatform();
    const { runtime, settled } = fakeAgentRuntime(platform);
    const { accountId, workspace } = await personalWorkspace();

    const movedSince = async (after: number) => {
      const { head, moved } = await workspace.changes({ after });
      const { threads } = await workspace.agent.list({});

      return { head, listed: threads.map(({ status }) => status), threads: moved?.threads };
    };

    const { head } = await workspace.changes({});

    const release = platform.holdHooks("turn.settled");
    const { threadId } = await sendToAgent(runtime, accountId, { text: "Hello" });
    await platform.turnsSettled();
    const running = await movedSince(head);
    assert.partialDeepStrictEqual(running, { listed: ["running"], threads: [threadId] });

    await release();
    const idle = await movedSince(running.head);
    assert.partialDeepStrictEqual(idle, { listed: ["idle"], threads: [threadId] });

    await deleteAgentThread(runtime, accountId, threadId);
    await settled();
    assert.partialDeepStrictEqual(await movedSince(idle.head), { listed: [], threads: [threadId] });
  });

  it("names nothing another account wrote", async () => {
    const { workspace } = await personalWorkspace();
    await note(workspace, "Mine.");
    const { head } = await workspace.changes({});
    const { workspace: stranger } = await personalWorkspace();
    await note(stranger, "Theirs.");
    await note(stranger, "Theirs too.");

    assert.deepStrictEqual(await workspace.changes({ after: head }), { head, moved: null });
  });

  it("says every item moved past the most one answer names, and everything past a head it never reached", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await note(workspace, "Written.");
    const { head } = await workspace.changes({});

    for (let at = 0; at < 200; at += 1) {
      await seedItem(accountId, {
        fields: noteFixture({ savedAt: SAVED_AT, title: `Seeded ${String(at)}` }),
        seq: head,
      });
    }

    assert.deepStrictEqual(await workspace.changes({ after: head - 1 }), {
      head,
      moved: { items: "all", threads: [], tree: true },
    });
    assert.deepStrictEqual(await workspace.changes({ after: head + 5 }), {
      head,
      moved: { items: "all", threads: "all", tree: true },
    });
  });
});

dbSuite("the workspace's heads, as a device follows them", () => {
  it("tells the head at once, then each head a write moves it to, and ends when the device stops", async () => {
    const { workspace } = await personalWorkspace();
    const stop = new AbortController();
    const heads = await workspace.heads(undefined, { signal: stop.signal });
    const told: number[] = [];

    for await (const { head } of heads) {
      told.push(head);

      if (told.length === 1) {
        await note(workspace, "Moves the head.");
      } else {
        stop.abort();
      }
    }

    assert.strictEqual(told.length, 2);
    assert.ok((told[1] ?? 0) > (told[0] ?? 0));
  });
});
