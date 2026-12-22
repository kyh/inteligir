import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { deferred } from "@repo/contract/deferred";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { isDeepStrictEqual } from "node:util";

import { workspaceQueries } from "@repo/client/workspace-queries";
import { createPageQueryClient } from "../cloud/v1.ts";
import type { WorkspaceGoes } from "../workspace-history.ts";
import { createFrameStore } from "../frame-store.ts";
import { asks } from "./ask.ts";
import { workspaceCommands } from "./workspace-commands.ts";
import type { Target } from "./workspace-selection.ts";
import type { WorkspaceVerbs } from "./workspace-verbs.ts";

const NOTE = "0199a4c2-0000-7000-8000-0000000000d1";

const idsOf = (...ids: string[]) => ({ ids, kind: "ids" }) satisfies Target;

const spyVerbs = () => {
  const heard = { move: deferred(), remove: deferred(), saveView: deferred() };

  const verbs = {
    addFiles: mock.fn<WorkspaceVerbs["addFiles"]>(),
    createFolder: mock.fn<WorkspaceVerbs["createFolder"]>(),
    duplicate: mock.fn<WorkspaceVerbs["duplicate"]>(async () => await Promise.resolve("copy")),
    createNote: mock.fn<WorkspaceVerbs["createNote"]>(() => NOTE),
    deleteFolder: mock.fn<WorkspaceVerbs["deleteFolder"]>(),
    move: mock.fn<WorkspaceVerbs["move"]>(async () => {
      heard.move.resolve();
      await Promise.resolve();
    }),
    pin: mock.fn<WorkspaceVerbs["pin"]>(),
    purge: mock.fn<WorkspaceVerbs["purge"]>(),
    refresh: mock.fn<WorkspaceVerbs["refresh"]>(),
    remove: mock.fn<WorkspaceVerbs["remove"]>(async () => {
      heard.remove.resolve();
      await Promise.resolve();
    }),
    renameFolder: mock.fn<WorkspaceVerbs["renameFolder"]>(),
    restore: mock.fn<WorkspaceVerbs["restore"]>(),
    removeView: mock.fn<WorkspaceVerbs["removeView"]>(),
    saveLinks: mock.fn<WorkspaceVerbs["saveLinks"]>(),
    saveView: mock.fn<WorkspaceVerbs["saveView"]>(() => {
      heard.saveView.resolve();
    }),
    saveProperty: mock.fn<WorkspaceVerbs["saveProperty"]>(),
    removeProperty: mock.fn<WorkspaceVerbs["removeProperty"]>(),
    setProperty: mock.fn<WorkspaceVerbs["setProperty"]>(async () => {
      await Promise.reject(new Error("The workspace refused it."));
    }),
  } satisfies WorkspaceVerbs;

  return { heard, verbs };
};

const commandsAt = async (
  place: Partial<ReturnType<WorkspaceGoes["now"]>> = {},
  fake = createFakeWorkspace(),
) => {
  const { client } = fake.device("page");
  const wire = { client, orpc: createTanstackQueryUtils(client) };
  const queryClient = createPageQueryClient();
  await queryClient.query(workspaceQueries(wire).scopes());

  const opened = deferred();

  const goes = {
    closeFile: mock.fn<WorkspaceGoes["closeFile"]>(),
    now: () => ({
      filter: {},
      find: null,
      kind: null,
      openFile: null,
      scope: { kind: "all" },
      settings: false,
      view: null,
      words: null,
      ...place,
    }),
    openFile: mock.fn<WorkspaceGoes["openFile"]>(() => {
      opened.resolve();
    }),
    openSettings: mock.fn<WorkspaceGoes["openSettings"]>(),
    showFilter: mock.fn<WorkspaceGoes["showFilter"]>(),
    showKind: mock.fn<WorkspaceGoes["showKind"]>(),
    showScope: mock.fn<WorkspaceGoes["showScope"]>(),
    showView: mock.fn<WorkspaceGoes["showView"]>(),
    showWords: mock.fn<WorkspaceGoes["showWords"]>(),
  } satisfies Parameters<typeof workspaceCommands>[0]["goes"];

  const { heard, verbs } = spyVerbs();
  const frame = createFrameStore();

  return {
    commands: workspaceCommands({ goes, queryClient, verbs, wire, frame }),
    goes,
    heard: { ...heard, openFile: opened },
    verbs,
    frame,
  };
};

const folderAsk = () => {
  const ask = asks.getState().open;

  if (ask?.kind !== "parent") {
    throw new Error("no ask for a folder stands");
  }

  return ask;
};

describe("a command", () => {
  it("saves everything the listing is narrowed by as the view's rules", async () => {
    const { commands, heard, verbs } = await commandsAt({
      filter: { savedWithin: "week", site: "example.com" },
      kind: "url",
      words: "tax",
    });

    commands.saveView();
    const ask = asks.getState().open;

    if (ask?.kind !== "name") {
      throw new Error("no ask for a name stands");
    }

    ask.answer("Tax pages");
    await heard.saveView.promise;

    assert.deepStrictEqual(verbs.saveView.mock.calls[0]?.arguments[0].filter, {
      match: "all",
      rules: [
        { on: { field: "kind" }, op: "is", value: "url" },
        { on: { field: "title" }, op: "contains", value: "tax" },
        { on: { field: "site" }, op: "is", value: "example.com" },
        { on: { field: "saved" }, op: "on_or_after", value: "one_week_ago" },
      ],
    });
  });

  it("asks for a folder before a move, and moves nothing once the ask is let go", async () => {
    const { commands, heard, verbs } = await commandsAt();

    commands.move(idsOf("a", "b"));
    assert.strictEqual(folderAsk().count, 2);
    folderAsk().answer({ parentId: "f1" });
    await heard.move.promise;
    assert.deepStrictEqual(
      verbs.move.mock.calls.map(({ arguments: args }) => args),
      [[idsOf("a", "b"), "f1"]],
    );

    commands.move(idsOf("a"));
    folderAsk().answer(null);
    await Promise.resolve();
    assert.strictEqual(verbs.move.mock.callCount(), 1);
  });

  it("makes a note where the shown scope saves and opens it: a listed folder's, or none for a folder the workspace no longer lists", async () => {
    const fake = createFakeWorkspace();
    const parentId = fake.seed.folder("Reading");
    const inFolder = await commandsAt({ scope: { parentId, kind: "parent" } }, fake);

    const gone = await commandsAt(
      { scope: { parentId: "deleted-elsewhere", kind: "parent" } },
      fake,
    );

    inFolder.commands.newNote();
    gone.commands.newNote();

    await inFolder.heard.openFile.promise;
    assert.deepStrictEqual(
      inFolder.goes.openFile.mock.calls.map(({ arguments: args }) => args),
      [[NOTE]],
    );
    assert.ok(
      inFolder.verbs.createNote.mock.calls.some(({ arguments: args }) =>
        isDeepStrictEqual(args, [{ parentId }]),
      ),
    );
    assert.ok(
      gone.verbs.createNote.mock.calls.some(({ arguments: args }) =>
        isDeepStrictEqual(args, [{ parentId: null }]),
      ),
    );
  });

  it("makes a note in a list's group, then sets it there, and opens it when only the setting is refused", async () => {
    const listId = "0199a4c2-0000-7000-8000-0000000000e1";
    const { commands, goes, heard, verbs } = await commandsAt();
    const op = { key: "Status", op: "property", value: "Doing" } satisfies PropertyOp;

    commands.newNoteIn(listId, op);

    await heard.openFile.promise;
    assert.deepStrictEqual(
      verbs.createNote.mock.calls.map(({ arguments: args }) => args),
      [[{ parentId: listId }]],
    );
    assert.deepStrictEqual(
      verbs.setProperty.mock.calls.map(({ arguments: args }) => args),
      [[NOTE, op]],
    );
    assert.deepStrictEqual(
      goes.openFile.mock.calls.map(({ arguments: args }) => args),
      [[NOTE]],
    );
  });

  it("leaves the open file unasked when it is among what a delete takes", async () => {
    const { commands, goes, heard, verbs } = await commandsAt({ openFile: NOTE });

    commands.remove(idsOf(NOTE));

    await heard.remove.promise;
    assert.deepStrictEqual(
      verbs.remove.mock.calls.map(({ arguments: args }) => args),
      [[idsOf(NOTE)]],
    );
    assert.deepStrictEqual(
      goes.closeFile.mock.calls.map(({ arguments: args }) => args),
      [[{ unasked: true }]],
    );
  });

  it("puts the palette away, words and all, before Settings or the agent opens over it", async () => {
    const { commands, goes, frame } = await commandsAt();
    const palette = () => frame.store.getState().paletteQuery;

    frame.typePalette("unseen");
    assert.strictEqual(palette(), null);
    commands.openPalette();
    frame.typePalette("plans");
    commands.openPalette();
    assert.strictEqual(palette(), "plans");

    commands.openSettings();
    assert.strictEqual(palette(), null);
    assert.strictEqual(goes.openSettings.mock.callCount(), 1);

    commands.openPalette();
    assert.strictEqual(palette(), "");
    commands.askAgent();
    assert.strictEqual(palette(), null);
    assert.strictEqual(frame.store.getState().panelTab, "agent");
  });
});
