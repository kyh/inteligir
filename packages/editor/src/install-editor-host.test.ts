import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

import { getEditorHostActions } from "@repo/editor/host-io";
import type { EditorHost, EditorHostActions } from "@repo/editor/host-io";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";

describe("installing the editor's host", () => {
  it("takes no host that leaves a capability out", () => {
    const withoutActions: Omit<EditorHost, "actions"> extends EditorHost ? true : false = false;

    const withoutAgent: Omit<EditorHostActions, "agent"> extends EditorHostActions ? true : false =
      false;

    const withoutFiles: Omit<EditorHostActions, "files"> extends EditorHostActions ? true : false =
      false;

    assert.deepStrictEqual([withoutActions, withoutAgent, withoutFiles], [false, false, false]);
  });

  it("hands a deep node the actions it was installed with", () => {
    const createNote = mock.fn(async () => await Promise.resolve("made"));
    installFakeEditorHost({ createNote });

    void getEditorHostActions().files.createNote({ blocks: [], title: "Errands" });
    assert.deepStrictEqual(
      createNote.mock.calls.map((call) => call.arguments),
      [[{ blocks: [], title: "Errands" }]],
    );
  });
});
