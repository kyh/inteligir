import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ExportAsk, ExportNews } from "./export-news.ts";
import { createExportStore, EXPORT_BROKE, exportFileName, exportUnloadAsks } from "./export-run.ts";
import type { ExportRun, ExportTarget, ExportThread, ThreadEars } from "./export-run.ts";

const COUNTS = { filesMissing: 0, items: 2, propertiesLeftOut: 0 };

const TARGET: ExportTarget = {
  ask: { kind: "download" },
  name: "Inteligir workspace 2026-11-19.zip",
};

const fakeHost = (target: ExportTarget | null = TARGET) => {
  const sent: ExportAsk[] = [];
  const delivered: { zip: Blob; name: string }[] = [];
  const workers: ThreadEars[] = [];
  let closed = 0;

  const store = createExportStore({
    choose: async () => await Promise.resolve(target),
    deliver: (zip, name) => {
      delivered.push({ name, zip });
    },
    spawn: (heard) => {
      workers.push(heard);

      return {
        close: () => {
          closed += 1;
        },
        send: (ask) => {
          sent.push(ask);
        },
      } satisfies ExportThread;
    },
  });

  const tell = (news: ExportNews) => {
    workers.at(-1)?.heard(news);
  };

  return { closed: () => closed, delivered, sent, store, tell, workers };
};

describe(createExportStore.name, () => {
  it("ignores starts while listing and stop and error messages after completion", async () => {
    const host = fakeHost();
    await host.store.start(() => {});
    const listing = host.store.get();
    assert.deepStrictEqual(listing, { kind: "listing" });
    await host.store.start(() => {});
    assert.strictEqual(host.store.get(), listing);
    host.tell({ counts: COUNTS, kind: "done", zip: null });
    const done = host.store.get();
    assert.deepStrictEqual(done, { counts: COUNTS, kind: "done" });
    host.store.stop();
    host.workers.at(-1)?.broke();
    assert.strictEqual(host.store.get(), done);
  });

  it("says how far it got when it stops, and fails when its thread breaks", async () => {
    const host = fakeHost();
    const writing = { kind: "writing", total: 9, written: 4 } satisfies ExportNews;
    await host.store.start(() => {});
    host.tell(writing);
    host.store.stop();
    assert.deepStrictEqual(host.store.get(), { kind: "stopped", written: 4 });
    await host.store.start(() => {});
    host.tell(writing);
    host.workers.at(-1)?.broke();
    assert.deepStrictEqual(host.store.get(), { kind: "failed", message: EXPORT_BROKE });
  });

  it("hands the thread where the zip goes, downloads a zip it hands back, and closes it at the end", async () => {
    const host = fakeHost();
    await host.store.start(() => {});
    assert.deepStrictEqual(host.sent, [TARGET.ask]);
    host.tell({ kind: "writing", total: 2, written: 1 });
    assert.strictEqual(host.closed(), 0);
    const zip = new Blob(["zip"]);
    host.tell({ counts: COUNTS, kind: "done", zip });
    assert.deepStrictEqual(host.delivered, [{ name: TARGET.name, zip }]);
    assert.deepStrictEqual(host.store.get(), { counts: COUNTS, kind: "done" });
    assert.strictEqual(host.closed(), 1);
  });

  it("starts nothing when the person closes the picker", async () => {
    const host = fakeHost(null);
    await host.store.start(() => {});
    assert.deepStrictEqual(host.sent, []);
    assert.deepStrictEqual(host.store.get(), { kind: "idle" });
  });

  it("closes the thread on Stop, downloads nothing after, and starts no second while one runs", async () => {
    const host = fakeHost();
    await host.store.start(() => {});
    await host.store.start(() => {});
    assert.strictEqual(host.sent.length, 1);
    host.store.stop();
    assert.deepStrictEqual(host.store.get(), { kind: "stopped", written: 0 });
    assert.strictEqual(host.closed(), 1);
    host.tell({ counts: COUNTS, kind: "done", zip: new Blob(["zip"]) });
    assert.deepStrictEqual(host.delivered, []);
  });

  it("ignores a stopped worker after a second export starts", async () => {
    const host = fakeHost();
    await host.store.start(() => {});
    host.store.stop();
    await host.store.start(() => {});
    const [first] = host.workers;
    assert.ok(first);
    first.heard({ counts: COUNTS, kind: "done", zip: new Blob(["old"]) });
    first.broke();
    assert.deepStrictEqual(host.delivered, []);
    assert.deepStrictEqual(host.store.get(), { kind: "listing" });
    assert.strictEqual(host.closed(), 1);
  });

  it("hands a session's end to the tab, and goes on", async () => {
    const host = fakeHost();
    const ends: string[] = [];
    await host.store.start((end) => {
      ends.push(end);
    });
    host.tell({ end: "signed-out", kind: "session-ended" });
    assert.deepStrictEqual(ends, ["signed-out"]);
    assert.deepStrictEqual(host.store.get(), { kind: "listing" });
  });
});

describe(exportUnloadAsks.name, () => {
  const runs: readonly ExportRun[] = [
    { kind: "idle" },
    { kind: "listing" },
    { kind: "writing", total: 3, written: 1 },
    { counts: COUNTS, kind: "done" },
    { kind: "stopped", written: 1 },
    { kind: "failed", message: EXPORT_BROKE },
  ];

  it("asks as the tab closes only while the run lists or writes", () => {
    assert.deepStrictEqual(
      runs.flatMap((run) => (exportUnloadAsks(run, { kind: "live" }) ? [run.kind] : [])),
      ["listing", "writing"],
    );
  });

  it("never asks once the session ended, on its way to the sign-in", () => {
    for (const run of runs) {
      assert.strictEqual(exportUnloadAsks(run, { kind: "ended", why: "signed-out" }), false);
      assert.strictEqual(exportUnloadAsks(run, { kind: "left" }), false);
    }
  });
});

describe(exportFileName.name, () => {
  it("names the zip by the day on this device", () => {
    assert.strictEqual(
      exportFileName(new Date(2026, 0, 5, 23, 59)),
      "Inteligir workspace 2026-01-05.zip",
    );
  });
});
