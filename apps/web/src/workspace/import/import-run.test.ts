import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ImportAsk, ImportNews } from "./import-news.ts";
import { createImportStore, IMPORT_BROKE, importUnloadAsks } from "./import-run.ts";
import type { ImportRun, ImportThread, ThreadEars } from "./import-run.ts";

const NONE = { added: 0, alreadySaved: 0, unreadable: 0 };
const ASK: ImportAsk = { file: new Blob(["url\n"]), source: "raindrop" };

const fakeThread = () => {
  const sent: ImportAsk[] = [];
  let ears: ThreadEars | null = null;
  let closed = 0;

  const spawn = (heard: ThreadEars) => {
    ears = heard;

    return {
      close: () => {
        closed += 1;
      },
      send: (ask) => {
        sent.push(ask);
      },
    } satisfies ImportThread;
  };

  const tell = (news: ImportNews) => {
    ears?.heard(news);
  };

  return {
    closed: () => closed,
    sent,
    spawn,
    tell,
    broke: () => {
      ears?.broke();
    },
  };
};

describe(createImportStore.name, () => {
  it("ignores starts while reading and stop and error messages after completion", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    store.start({ ...ASK, source: "markdown" }, () => {});
    store.start(ASK, () => {});
    assert.deepStrictEqual(store.get(), { kind: "reading", source: "markdown" });
    thread.tell({ counts: NONE, kind: "done" });
    const done = store.get();
    assert.deepStrictEqual(done, { counts: NONE, kind: "done" });
    store.stop();
    thread.broke();
    assert.strictEqual(store.get(), done);
  });

  it("counts file uploads and stops with none added while uploading", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    store.start(ASK, () => {});
    thread.tell({ kept: 2, kind: "keeping", total: 5 });
    assert.deepStrictEqual(store.get(), { kept: 2, kind: "keeping", source: ASK.source, total: 5 });
    store.stop();
    assert.deepStrictEqual(store.get(), { counts: NONE, kind: "stopped" });
  });

  it("keeps what it added when it stops or its thread breaks", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    const counts = { ...NONE, added: 4 };
    const writing = { counts, kind: "writing", total: 9 } satisfies ImportNews;
    store.start(ASK, () => {});
    thread.tell(writing);
    store.stop();
    assert.deepStrictEqual(store.get(), { counts, kind: "stopped" });
    store.start(ASK, () => {});
    thread.tell(writing);
    thread.broke();
    assert.deepStrictEqual(store.get(), { counts, kind: "failed", message: IMPORT_BROKE });
  });

  it("hands the thread its file, and closes it at the run's end", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    store.start(ASK, () => {});
    assert.deepStrictEqual(thread.sent, [ASK]);
    thread.tell({ counts: NONE, kind: "writing", total: 1 });
    assert.strictEqual(thread.closed(), 0);
    thread.tell({ counts: { ...NONE, added: 1 }, kind: "done" });
    assert.deepStrictEqual(store.get(), { counts: { ...NONE, added: 1 }, kind: "done" });
    assert.strictEqual(thread.closed(), 1);
  });

  it("closes the thread on Stop, and starts no second while one runs", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    store.start(ASK, () => {});
    store.start({ ...ASK, source: "markdown" }, () => {});
    assert.strictEqual(thread.sent.length, 1);
    store.stop();
    assert.deepStrictEqual(store.get(), { counts: NONE, kind: "stopped" });
    assert.strictEqual(thread.closed(), 1);
  });

  it("can start again after the browser refuses to create its worker", () => {
    const thread = fakeThread();
    let blocked = true;

    const store = createImportStore((ears) => {
      if (blocked) {
        throw new Error("worker unavailable");
      }

      return thread.spawn(ears);
    });

    store.start(ASK, () => {});
    assert.deepStrictEqual(store.get(), { counts: NONE, kind: "failed", message: IMPORT_BROKE });
    blocked = false;
    store.start(ASK, () => {});
    assert.deepStrictEqual(thread.sent, [ASK]);
  });

  it("stays stopped when the session handler cancels the import", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    store.start(ASK, store.stop);
    thread.tell({ end: "signed-out", kind: "session-ended" });
    assert.deepStrictEqual(store.get(), { counts: NONE, kind: "stopped" });
    assert.strictEqual(thread.closed(), 1);
  });

  it("hands a session's end to the tab, and goes on", () => {
    const thread = fakeThread();
    const store = createImportStore(thread.spawn);
    const ends: string[] = [];
    store.start(ASK, (end) => {
      ends.push(end);
    });
    thread.tell({ end: "signed-out", kind: "session-ended" });
    assert.deepStrictEqual(ends, ["signed-out"]);
    assert.deepStrictEqual(store.get(), { kind: "reading", source: "raindrop" });
  });
});

describe(importUnloadAsks.name, () => {
  const runs: readonly ImportRun[] = [
    { kind: "idle" },
    { kind: "reading", source: "markdown" },
    { kept: 1, kind: "keeping", source: "markdown", total: 2 },
    { counts: NONE, kind: "writing", source: "markdown", total: 3 },
    { counts: NONE, kind: "done" },
    { counts: NONE, kind: "stopped" },
    { counts: NONE, kind: "failed", message: IMPORT_BROKE },
  ];

  it("asks as the tab closes only while the run reads, uploads or lands", () => {
    assert.deepStrictEqual(
      runs.flatMap((run) => (importUnloadAsks(run, { kind: "live" }) ? [run.kind] : [])),
      ["reading", "keeping", "writing"],
    );
  });

  it("never asks once the session ended, on its way to the sign-in", () => {
    for (const run of runs) {
      assert.strictEqual(importUnloadAsks(run, { kind: "ended", why: "signed-out" }), false);
      assert.strictEqual(importUnloadAsks(run, { kind: "left" }), false);
    }
  });
});
