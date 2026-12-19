import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPlateEditor } from "platejs/react";

import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { workspaceTitles } from "@repo/editor/host-io";
import type { LinkTarget } from "@repo/editor/host-io";
import { EDITOR_KIT } from "@repo/editor/kits/editor-kit";
import { MENTION_PICKER_MAX_ROWS, linkWords, mentionRows } from "@repo/editor/mention/mention-rows";
import { installFakeEditorHost } from "@repo/editor/test-support/fake-editor-host.test-utils";

const WORKSPACE_NOTES = 5000;

const PLAN = "0190a000-0000-7000-8000-000000000001";
const PLANTS = "0190a000-0000-7000-8000-000000000002";

const workspace = (titles: readonly LinkTarget[]) => {
  const { calls } = installFakeEditorHost({ titles });

  const editor = createPlateEditor({
    plugins: EDITOR_KIT,
    value: [{ children: [{ text: "see [" }], type: "p" }],
  });

  editor.tf.select(editor.api.end([0]));

  return {
    calls,
    editor,
    markdown: () => serializeNote(editor),
    titles: workspaceTitles.getState(),
  };
};

const shown = (rows: ReturnType<typeof mentionRows>) =>
  rows.map((row) => (row.kind === "link" ? row.target.title : `Create ${row.title}`));

const notesHolding = (word: string) =>
  Array.from({ length: WORKSPACE_NOTES }, (_, i) => ({
    id: `0190a000-0000-7000-8000-${String(i).padStart(12, "0")}`,
    title: `n ${word} ${String(i)}`,
  }));

describe("the [[ picker over a large workspace", () => {
  it("offers no more rows than the cap", () => {
    const { titles } = workspace(notesHolding("note"));
    assert.strictEqual(mentionRows(titles, "").length, MENTION_PICKER_MAX_ROWS);
  });

  it("ranks a title prefix above every hit mid-title before cutting", () => {
    const { titles } = workspace([
      ...notesHolding("road"),
      { id: "0190a000-0000-7000-8000-ffffffffffff", title: "Roadmap" },
    ]);

    assert.strictEqual(shown(mentionRows(titles, "road"))[0], "Roadmap");
  });
});

describe("the [[ picker's rows", () => {
  it("links the row picked by its id, under the title it goes by", () => {
    const { editor, markdown, titles } = workspace([
      { id: PLANTS, title: "Plants" },
      { id: PLAN, title: "Plan" },
    ]);

    const row = mentionRows(titles, "plan").find(
      (candidate) => candidate.kind === "link" && candidate.target.id === PLAN,
    );

    row?.onSelect(editor);
    assert.strictEqual(markdown(), `see [Plan](mention:${PLAN})\n`);
  });

  it("offers Create for a title no file has, and makes the note before linking it", async () => {
    const { calls, editor, markdown, titles } = workspace([{ id: PLAN, title: "Plan" }]);
    const rows = mentionRows(titles, "Wading birds");
    assert.deepStrictEqual(shown(rows), ["Create Wading birds"]);

    rows[0]?.onSelect(editor);
    await waitFor(() => {
      assert.strictEqual(markdown(), "see [Wading birds](mention:note-1)\n");
    });
    assert.deepStrictEqual(calls, [
      { action: "createNote", args: [{ blocks: [], title: "Wading birds" }] },
    ]);
  });

  it("offers no Create for a title an file has, whatever its case", () => {
    const { titles } = workspace([{ id: PLAN, title: "Plan" }]);
    assert.deepStrictEqual(shown(mentionRows(titles, "plan")), ["Plan"]);
  });
});

describe("]] after typed words", () => {
  it("links the file the words name, whatever their case", () => {
    const { editor, markdown, titles } = workspace([
      { id: PLAN, title: "Q3/Q4 plan" },
      { id: PLANTS, title: "Plants" },
    ]);

    linkWords(editor, titles, "q3/q4 PLAN");
    assert.strictEqual(markdown(), `see [Q3/Q4 plan](mention:${PLAN})\n`);
  });

  it("links neither of two files one title names, as the workspace's own link does", () => {
    const { editor, markdown, titles } = workspace([
      { id: PLAN, title: "Q3/Q4 plan" },
      { id: PLANTS, title: "Q3/Q4 Plan" },
    ]);

    linkWords(editor, titles, "q3/q4 plan");
    assert.strictEqual(markdown(), "see \\[\\[q3/q4 plan]]\n");
  });

  it("leaves words no file is titled the text they are", () => {
    const { editor, markdown, titles } = workspace([{ id: PLAN, title: "Plan" }]);
    linkWords(editor, titles, "Someday");
    assert.strictEqual(markdown(), "see \\[\\[Someday]]\n");
  });

  it("offers no Create and links nothing before the workspace's titles are in", () => {
    const { editor, markdown } = workspace([{ id: PLAN, title: "Plan" }]);
    assert.deepStrictEqual(mentionRows(null, "Plan"), []);
    linkWords(editor, null, "Plan");
    assert.strictEqual(markdown(), "see \\[\\[Plan]]\n");
  });
});
