import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { createSlateEditor } from "platejs";
import type { Value } from "platejs";
import { createPlateEditor } from "platejs/react";

import { deferred } from "@repo/contract/deferred";
import { toast } from "@repo/ui/lib/toast";
import { fileSha } from "@repo/contract/workspace/file-sha";

import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { fileNotKept, fileTooLarge, filesToKeep, placeFiles } from "@repo/editor/kits/image-kit";
import { registerLiveEditor } from "@repo/editor/live-editor";
import { OpenItemPlugin } from "@repo/editor/open-item";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";
import type { FakeEditorHostOptions } from "@repo/editor/test-support/fake-editor-host.test-utils";

const ITEM = "0190a000-0000-7000-8000-00000000000a";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const picture = () => new File([PNG], "shot.png", { type: "image/png" });
const pdf = () => new File(["%PDF-1.7"], "Lecture notes.pdf", { type: "application/pdf" });

const transfer = (files: readonly File[], types = ["Files"]) => ({ files, types });

let refused: string[] = [];

beforeEach(() => {
  refused = [];
  mock.method(toast, "error", (message: string) => {
    refused.push(message);

    return "";
  });
});

afterEach(() => {
  mock.restoreAll();
});

const open = (options: FakeEditorHostOptions = {}) => {
  const host = installFakeEditorHost(options);
  const value: Value = [{ children: [{ text: "Before the picture." }], type: "p" }];

  const editor = createPlateEditor({
    plugins: [...EDITOR_KIT, OpenItemPlugin.configure({ options: { itemId: ITEM } })],
    value,
  });

  const off = registerLiveEditor(ITEM, editor);
  editor.tf.select(editor.api.end([0]));

  const place = async (files: readonly File[]) => {
    await placeFiles(editor, files, editor.selection);
  };

  return { editor, host, off, place };
};

const blocksOf = (editor: ReturnType<typeof open>["editor"]) =>
  editor.children.map((block) => ({ name: block.name, sha: block.sha, type: block.type }));

describe("what the editor keeps from a paste or a drop", () => {
  it("is every file, pasted or dropped", () => {
    assert.strictEqual(filesToKeep(transfer([picture()]), "paste").length, 1);
    assert.strictEqual(filesToKeep(transfer([pdf(), picture()]), "drop").length, 2);
  });

  it("is not a browser's copy of a web picture, whose markup the paste reads", () => {
    assert.deepStrictEqual(filesToKeep(transfer([picture()], ["Files", "text/html"]), "paste"), []);
    assert.strictEqual(
      filesToKeep(transfer([picture()], ["Files", "text/html"]), "drop").length,
      1,
    );
  });

  it("is nothing for text alone", () => {
    assert.deepStrictEqual(filesToKeep(transfer([], ["text/plain"]), "drop"), []);
  });

  it("refuses in words that name no path, folder or byte count", () => {
    assert.strictEqual(
      fileTooLarge("shot.png", 100 * 1024 * 1024),
      "“shot.png” is larger than 100 MB, the most one file can be.",
    );
    assert.doesNotMatch(fileNotKept("shot.png"), /path|folder|bytes/iu);
  });
});

describe("files placed in a note's text", () => {
  it("keeps a picture once, by its sha, as a picture block", async () => {
    const { editor, host, off, place } = open();
    await place([picture()]);

    assert.ok(
      blocksOf(editor).some(
        (block) => block.sha === fileSha(PNG) && block.type === "img" && block.name === undefined,
      ),
    );
    assert.deepStrictEqual(
      host.calls.filter((call) => call.action === "keepBlob"),
      [{ action: "keepBlob", args: [PNG, "image/png"] }],
    );
    assert.deepStrictEqual(refused, []);
    off();
  });

  it("keeps a file and names it in a file block", async () => {
    const { editor, off, place } = open();
    await place([pdf()]);

    assert.ok(
      blocksOf(editor).some(
        (block) =>
          block.name === "Lecture notes.pdf" &&
          block.sha === fileSha(new TextEncoder().encode("%PDF-1.7")) &&
          block.type === "file",
      ),
    );
    off();
  });

  it("keeps a file whose type the browser cannot tell as plain bytes, named in a file block", async () => {
    const { editor, host, off, place } = open();
    await place([new File(["x"], "plan.sketch")]);

    assert.ok(
      blocksOf(editor).some((block) => block.name === "plan.sketch" && block.type === "file"),
    );
    assert.deepStrictEqual(
      host.calls.flatMap((call) =>
        call.action === "keepBlob" ? [[[...call.args[0]], call.args[1]]] : [],
      ),
      [[[...new TextEncoder().encode("x")], "application/octet-stream"]],
    );
    assert.deepStrictEqual(refused, []);
    off();
  });

  it("lands several at the end of a block in the order they came, the caret after the last", async () => {
    const { editor, off, place } = open();
    await place([
      new File(["%PDF-1.7 one"], "one.pdf", { type: "application/pdf" }),
      new File(["%PDF-1.7 two"], "two.pdf", { type: "application/pdf" }),
    ]);

    assert.deepStrictEqual(
      blocksOf(editor).map(({ name, type }) => [type, name]),
      [
        ["p", undefined],
        ["file", "one.pdf"],
        ["file", "two.pdf"],
        ["p", undefined],
      ],
    );
    assert.strictEqual(editor.api.void(), undefined);
    assert.deepStrictEqual(editor.selection?.anchor.path, [3, 0]);
    off();
  });

  it("refuses one past the workspace's size in words, reading and keeping none of it", async () => {
    const { editor, host, off, place } = open({ fileMaxBytes: 4 });
    const before = JSON.stringify(editor.children);
    const big = picture();
    const read = mock.method(big, "arrayBuffer");

    await place([big]);

    assert.deepStrictEqual(refused, [fileTooLarge("shot.png", 4)]);
    assert.strictEqual(read.mock.callCount(), 0);
    assert.deepStrictEqual(host.calls, []);
    assert.strictEqual(JSON.stringify(editor.children), before);
    off();
  });

  it("refuses one the host could not keep in words, inserting nothing", async () => {
    const { editor, off, place } = open({
      keepBlob: async () => await Promise.reject(new Error("the disk is full")),
    });

    const before = JSON.stringify(editor.children);

    await place([picture()]);

    assert.deepStrictEqual(refused, [fileNotKept("shot.png")]);
    assert.strictEqual(JSON.stringify(editor.children), before);
    off();
  });

  it("says a file kept after its surface was drawn again was not added, and adds no block", async () => {
    const kept = deferred<{ readonly sha: string }>();
    const { editor, off, place } = open({ keepBlob: async () => await kept.promise });

    const placing = place([picture()]);
    const offOther = registerLiveEditor(ITEM, createSlateEditor());
    kept.resolve({ sha: "a".repeat(64) });
    await placing;

    assert.deepStrictEqual(refused, [fileNotKept("shot.png")]);
    assert.ok(!blocksOf(editor).some((block) => block.type === "img"));
    offOther();
    off();
  });
});
