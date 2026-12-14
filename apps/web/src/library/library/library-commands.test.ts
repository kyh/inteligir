import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { deferred } from "@repo/contract/deferred";
import type { PropertyOp } from "@repo/contract/library/field-ops";
import { createFakeCell } from "@repo/contract/test-support/fake-cell.test-utils";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { isDeepStrictEqual } from "node:util";

import { libraryQueries } from "@repo/client/library-queries";
import { createPageQueryClient } from "../cloud/v1.ts";
import type { LibraryGoes } from "../library-history.ts";
import { createWorkspaceStore } from "../workspace-store.ts";
import { asks } from "./ask.ts";
import { libraryCommands } from "./library-commands.ts";
import type { Target } from "./library-selection.ts";
import type { LibraryVerbs } from "./library-verbs.ts";

const NOTE = "0199a4c2-0000-7000-8000-0000000000d1";

const idsOf = (...ids: string[]) => ({ ids, kind: "ids" }) satisfies Target;

const spyVerbs = () => {
  const heard = { move: deferred(), remove: deferred(), tag: deferred() };

  const verbs = {
    addFiles: mock.fn<LibraryVerbs["addFiles"]>(),
    createFolder: mock.fn<LibraryVerbs["createFolder"]>(),
    createNote: mock.fn<LibraryVerbs["createNote"]>(async () => await Promise.resolve(NOTE)),
    deleteFolder: mock.fn<LibraryVerbs["deleteFolder"]>(),
    inbox: mock.fn<LibraryVerbs["inbox"]>(),
    removeTag: mock.fn<LibraryVerbs["removeTag"]>(),
    renameTag: mock.fn<LibraryVerbs["renameTag"]>(),
    move: mock.fn<LibraryVerbs["move"]>(async () => {
      heard.move.resolve();
      await Promise.resolve();
    }),
    pin: mock.fn<LibraryVerbs["pin"]>(),
    purge: mock.fn<LibraryVerbs["purge"]>(),
    refresh: mock.fn<LibraryVerbs["refresh"]>(),
    remove: mock.fn<LibraryVerbs["remove"]>(async () => {
      heard.remove.resolve();
      await Promise.resolve();
    }),
    renameFolder: mock.fn<LibraryVerbs["renameFolder"]>(),
    restore: mock.fn<LibraryVerbs["restore"]>(),
    removeView: mock.fn<LibraryVerbs["removeView"]>(),
    saveLinks: mock.fn<LibraryVerbs["saveLinks"]>(),
    saveView: mock.fn<LibraryVerbs["saveView"]>(),
    setProperty: mock.fn<LibraryVerbs["setProperty"]>(async () => {
      await Promise.reject(new Error("The cell refused it."));
    }),
    tag: mock.fn<LibraryVerbs["tag"]>(async () => {
      heard.tag.resolve();
      await Promise.resolve();
    }),
  } satisfies LibraryVerbs;

  return { heard, verbs };
};

const commandsAt = async (
  place: Partial<ReturnType<LibraryGoes["now"]>> = {},
  cell = createFakeCell(),
) => {
  const { client } = cell.device("page");
  const wire = { client, orpc: createTanstackQueryUtils(client), outliving: client };
  const queryClient = createPageQueryClient();
  await queryClient.query(libraryQueries(wire).scopes());

  const opened = deferred();

  const goes = {
    closeItem: mock.fn<LibraryGoes["closeItem"]>(),
    now: () => ({
      filter: {},
      find: null,
      kind: null,
      openItem: null,
      scope: { kind: "all" },
      settings: false,
      words: null,
      ...place,
    }),
    openItem: mock.fn<LibraryGoes["openItem"]>(() => {
      opened.resolve();
    }),
    openSettings: mock.fn<LibraryGoes["openSettings"]>(),
    showFilter: mock.fn<LibraryGoes["showFilter"]>(),
    showKind: mock.fn<LibraryGoes["showKind"]>(),
    showScope: mock.fn<LibraryGoes["showScope"]>(),
    showView: mock.fn<LibraryGoes["showView"]>(),
    showWords: mock.fn<LibraryGoes["showWords"]>(),
  } satisfies Parameters<typeof libraryCommands>[0]["goes"];

  const { heard, verbs } = spyVerbs();
  const workspace = createWorkspaceStore();

  return {
    commands: libraryCommands({ goes, queryClient, verbs, wire, workspace }),
    goes,
    heard: { ...heard, openItem: opened },
    verbs,
    workspace,
  };
};

const folderAsk = () => {
  const ask = asks.getState().standing;

  if (ask?.kind !== "parent") {
    throw new Error("no ask for a folder stands");
  }

  return ask;
};

const tagsAsk = () => {
  const ask = asks.getState().standing;

  if (ask?.kind !== "tags") {
    throw new Error("no ask for a tag change stands");
  }

  return ask;
};

describe("a command", () => {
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

  it("offers to take off only the tags every subject read carries, counting a scope past them", async () => {
    const { commands, heard, verbs } = await commandsAt();

    const scope: Target = {
      count: 8512,
      kind: "scope",
      swept: { except: [], scope: { kind: "all" } },
    };

    commands.tag(scope, [["field", "spring"], ["spring"]]);
    assert.partialDeepStrictEqual(tagsAsk(), { count: 8512, held: ["spring"] });
    tagsAsk().answer({ add: [], remove: ["spring"] });

    await heard.tag.promise;
    assert.deepStrictEqual(
      verbs.tag.mock.calls.map(({ arguments: args }) => args),
      [[scope, { add: [], remove: ["spring"] }]],
    );
  });

  it("makes a note where the shown scope saves and opens it: a listed folder's, a tag's, or none for a folder the library no longer lists", async () => {
    const cell = createFakeCell();
    const parentId = cell.seed.folder("Reading");
    const inFolder = await commandsAt({ scope: { parentId, kind: "parent" } }, cell);
    const underTag = await commandsAt({ scope: { kind: "tag", tag: "field" } }, cell);

    const gone = await commandsAt(
      { scope: { parentId: "deleted-elsewhere", kind: "parent" } },
      cell,
    );

    inFolder.commands.newNote();
    underTag.commands.newNote();
    gone.commands.newNote();

    await inFolder.heard.openItem.promise;
    assert.deepStrictEqual(
      inFolder.goes.openItem.mock.calls.map(({ arguments: args }) => args),
      [[NOTE]],
    );
    assert.ok(
      inFolder.verbs.createNote.mock.calls.some(({ arguments: args }) =>
        isDeepStrictEqual(args, [{ parentId, tags: [] }]),
      ),
    );
    assert.ok(
      underTag.verbs.createNote.mock.calls.some(({ arguments: args }) =>
        isDeepStrictEqual(args, [{ parentId: null, tags: ["field"] }]),
      ),
    );
    assert.ok(
      gone.verbs.createNote.mock.calls.some(({ arguments: args }) =>
        isDeepStrictEqual(args, [{ parentId: null, tags: [] }]),
      ),
    );
  });

  it("makes a note in a list's group, then sets it there, and opens it when only the setting is refused", async () => {
    const listId = "0199a4c2-0000-7000-8000-0000000000e1";
    const { commands, goes, heard, verbs } = await commandsAt();
    const op = { key: "Status", op: "property", value: "Doing" } satisfies PropertyOp;

    commands.newNoteIn(listId, op);

    await heard.openItem.promise;
    assert.deepStrictEqual(
      verbs.createNote.mock.calls.map(({ arguments: args }) => args),
      [[{ parentId: listId, tags: [] }]],
    );
    assert.deepStrictEqual(
      verbs.setProperty.mock.calls.map(({ arguments: args }) => args),
      [[NOTE, op]],
    );
    assert.deepStrictEqual(
      goes.openItem.mock.calls.map(({ arguments: args }) => args),
      [[NOTE]],
    );
  });

  it("leaves the open item unasked when it is among what a delete takes", async () => {
    const { commands, goes, heard, verbs } = await commandsAt({ openItem: NOTE });

    commands.remove(idsOf(NOTE));

    await heard.remove.promise;
    assert.deepStrictEqual(
      verbs.remove.mock.calls.map(({ arguments: args }) => args),
      [[idsOf(NOTE)]],
    );
    assert.deepStrictEqual(
      goes.closeItem.mock.calls.map(({ arguments: args }) => args),
      [[{ unasked: true }]],
    );
  });

  it("puts the palette away, words and all, before Settings or the agent opens over it", async () => {
    const { commands, goes, workspace } = await commandsAt();
    const palette = () => workspace.store.getState().paletteQuery;

    workspace.typePalette("unseen");
    assert.strictEqual(palette(), null);
    commands.openPalette();
    workspace.typePalette("plans");
    commands.openPalette();
    assert.strictEqual(palette(), "plans");

    commands.openSettings();
    assert.strictEqual(palette(), null);
    assert.strictEqual(goes.openSettings.mock.callCount(), 1);

    commands.openPalette();
    assert.strictEqual(palette(), "");
    commands.askAgent();
    assert.strictEqual(palette(), null);
    assert.strictEqual(workspace.store.getState().panelTab, "agent");
  });
});
