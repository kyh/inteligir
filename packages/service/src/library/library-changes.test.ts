import type { BodyBlock } from "@repo/contract/library/derive-item";
import { noteFixture, paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { deleteAgentThread, sendToAgent } from "../agent/agent-sessions.ts";
import {
  createFakeAgentPlatform,
  fakeAgentRuntime,
} from "../test-support/fake-agent-platform.test-utils.ts";
import { createFolder, personalLibrary, seedItem } from "../test-support/library.fixture.ts";
import { mintLibraryId } from "./library-ids.ts";

const SAVED_AT = 1_700_000_000_000;

type Library = Awaited<ReturnType<typeof personalLibrary>>["library"];

const note = async (library: Library, text: string) => {
  const id = mintLibraryId(Date.now());
  const blocks: BodyBlock[] = [{ block: paragraph(`${id}-0`, text), section: "note" }];
  await library.items.create({
    blocks,
    parentId: null,
    id,
    savedAt: SAVED_AT,
    tags: [],
    title: text,
  });

  return id;
};

const seqOf = async (library: Library, id: string) => {
  const { seq } = await library.items.row({ id });

  return seq;
};

dbSuite("what moved in the library after a head", () => {
  it("learns the head alone on the first ask, and names nothing at the head", async () => {
    const { library } = await personalLibrary();
    assert.deepStrictEqual(await library.changes({}), { head: 0, moved: null });
    await note(library, "First.");

    const { head } = await library.changes({});
    assert.ok(head > 0);
    assert.deepStrictEqual(await library.changes({ after: head }), { head, moved: null });
  });

  it("names each item stamped past the head at its sequence, a purged one too, and a folder that moved", async () => {
    const { library } = await personalLibrary();
    const kept = await note(library, "Kept.");
    const gone = await note(library, "Gone.");
    const { head } = await library.changes({});

    await library.items.organize({ ids: [kept], title: "Kept still" });
    await library.items.delete({ ids: [gone] });
    await library.items.purge({ ids: [gone] });
    const after = await library.changes({ after: head });
    assert.deepStrictEqual(after.moved, {
      items: [
        { id: kept, seq: await seqOf(library, kept) },
        { id: gone, seq: after.head },
      ],
      threads: [],
      tree: true,
    });

    const reading = await createFolder(library, "Reading");
    const folders = await library.changes({ after: after.head });
    assert.deepStrictEqual(folders.moved, {
      items: [{ id: reading, seq: folders.head }],
      threads: [],
      tree: true,
    });
  });

  it("names a thread as it starts running, idles and is deleted, each by the next ask, as its list shows it, the delete once its session ended too", async () => {
    const platform = createFakeAgentPlatform();
    const { runtime, settled } = fakeAgentRuntime(platform);
    const { accountId, library } = await personalLibrary();

    const movedSince = async (after: number) => {
      const { head, moved } = await library.changes({ after });
      const { threads } = await library.agent.list({});

      return { head, listed: threads.map(({ status }) => status), threads: moved?.threads };
    };

    const { head } = await library.changes({});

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
    const { library } = await personalLibrary();
    await note(library, "Mine.");
    const { head } = await library.changes({});
    const { library: stranger } = await personalLibrary();
    await note(stranger, "Theirs.");
    await note(stranger, "Theirs too.");

    assert.deepStrictEqual(await library.changes({ after: head }), { head, moved: null });
  });

  it("says every item moved past the most one answer names, and everything past a head it never reached", async () => {
    const { accountId, library } = await personalLibrary();
    await note(library, "Written.");
    const { head } = await library.changes({});

    for (let at = 0; at < 200; at += 1) {
      await seedItem(accountId, {
        fields: noteFixture({ savedAt: SAVED_AT, title: `Seeded ${String(at)}` }),
        seq: head,
      });
    }

    assert.deepStrictEqual(await library.changes({ after: head - 1 }), {
      head,
      moved: { items: "all", threads: [], tree: true },
    });
    assert.deepStrictEqual(await library.changes({ after: head + 5 }), {
      head,
      moved: { items: "all", threads: "all", tree: true },
    });
  });
});

dbSuite("the library's heads, as a device follows them", () => {
  it("tells the head at once, then each head a write moves it to, and ends when the device stops", async () => {
    const { library } = await personalLibrary();
    const stop = new AbortController();
    const heads = await library.heads(undefined, { signal: stop.signal });
    const told: number[] = [];

    for await (const { head } of heads) {
      told.push(head);

      if (told.length === 1) {
        await note(library, "Moves the head.");
      } else {
        stop.abort();
      }
    }

    assert.strictEqual(told.length, 2);
    assert.ok((told[1] ?? 0) > (told[0] ?? 0));
  });
});
