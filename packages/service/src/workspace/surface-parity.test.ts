import { parityProblems } from "@repo/contract/test-support/surface-parity.test-utils";
import assert from "node:assert/strict";
import { it } from "node:test";

import { TAGGED_ROWS } from "./workspace-tools.ts";

const ACCOUNT =
  "a tool changes the workspace; the account and who may use it are the person's alone";

const CONVERSATION =
  "a conversation with the built-in agent, which a tool would have it start itself";

const BYTES = "moves a file's bytes, which a program on a device holds and a model can't send";

const CACHE = "keeps a screen up to date while it is open; a tool answers once";

const EDITOR = "an editor's half of a write, merged keystroke by keystroke; a model has edit_file";

const SCREEN = "draws a screen: a tool has the same as";

const EXCEPTIONS = {
  extras: {},
  gaps: {
    "account.assistants.list": ACCOUNT,
    "account.assistants.revoke": ACCOUNT,
    "account.delete": ACCOUNT,
    "account.devices.list": ACCOUNT,
    "account.devices.revoke": ACCOUNT,
    "workspace.agent.cancel": CONVERSATION,
    "workspace.agent.delete": CONVERSATION,
    "workspace.agent.events": CONVERSATION,
    "workspace.agent.list": CONVERSATION,
    "workspace.agent.send": CONVERSATION,
    "workspace.agent.undo": CONVERSATION,
    "workspace.agent.undoable": CONVERSATION,
    "workspace.blobs.reserve": BYTES,
    "workspace.blobs.settle": BYTES,
    "workspace.changes": CACHE,
    "workspace.files.attachments": `${SCREEN} read_file, which lists a file's attachments`,
    "workspace.files.create": `${EDITOR} and create_note`,
    "workspace.files.get": `${SCREEN} read_file`,
    "workspace.files.row": `${SCREEN} read_file`,
    "workspace.files.save": BYTES,
    "workspace.files.sweep":
      "changes files it doesn't name; a model names the files it read, so it sees what it changes",
    "workspace.files.syncBody": EDITOR,
    "workspace.files.upload": BYTES,
    "workspace.imports.named": BYTES,
    "workspace.imports.settle": BYTES,
    "workspace.imports.write": BYTES,
    "workspace.listing.children": `${SCREEN} list_files`,
    "workspace.listing.page": `${SCREEN} list_files and search_workspace`,
    "workspace.listing.scopes": `${SCREEN} list_folders`,
    "workspace.listing.titles": `${SCREEN} list_files and search_workspace`,
    "workspace.live": CACHE,
    "workspace.organize.suggest":
      "suggests where the extension files a page; a model reads list_folders and picks",
    "workspace.views.rows": `${SCREEN} read_view`,
    "workspace.write": `${EDITOR}, organize_files and the rest`,
  },
};

it("offers what the contract does as a tool, or says why not", () => {
  const offered = TAGGED_ROWS.map(({ path }) => `workspace.${path.join(".")}`);

  assert.deepStrictEqual(parityProblems(EXCEPTIONS, offered), []);
});
