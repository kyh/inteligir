import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { getEditorHostActions, getEditorHostIo, workspaceTitles } from "@repo/editor/host-io";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { fileSha } from "@repo/contract/workspace/file-sha";
import { createFakeWorkspace } from "@repo/contract/test-support/fake-workspace.test-utils";
import { onlineManager } from "@tanstack/react-query";
import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import { waitFor } from "@repo/contract/test-support/timers.test-utils";

import { pageData } from "../cloud/page-data.ts";
import { workspaceQueries } from "@repo/client/workspace-queries";
import { createPageQueryClient } from "../cloud/v1.ts";
import type { WorkspaceGoes } from "../workspace-history.ts";
import { createFrameStore } from "../frame-store.ts";
import { installPageEditorHost } from "./page-editor-host.ts";
import {
  BODY_DOCS,
  bodyOfDoc,
  docOfState,
  layBlocksOnDoc,
  stateOfDoc,
  updateSince,
  vectorOfDoc,
} from "@repo/editor/headless/body/body-doc";

const PLANS = "0199a4c2-0000-7000-8000-0000000000c1";
const GONE = "0199a4c2-0000-7000-8000-0000000000c2";
const ORIGIN = "https://workspace.test";

const paragraph = { children: [{ text: "Held by the workspace." }], id: "p1", type: "p" };

const fake = createFakeWorkspace({ docs: BODY_DOCS });
const page = fake.device("page");
const { client } = page;

const wire = { client, orpc: createTanstackQueryUtils(client) };

const nothing = () => {};

const held = (text: string) =>
  [{ block: { children: [{ text }], id: "p1", type: "p" }, section: "note" }] satisfies BodyBlock[];

const install = (
  upload: (request: Request) => Promise<Response>,
  openFile: string | null = null,
) => {
  const queryClient = createPageQueryClient();
  const frame = createFrameStore();

  const goes = {
    now: () => ({
      filter: {},
      find: null,
      kind: null,
      openFile,
      scope: { kind: "all" },
      settings: false,
      view: null,
      words: null,
    }),
    openFile: mock.fn<WorkspaceGoes["openFile"]>(),
    showScope: mock.fn<WorkspaceGoes["showScope"]>(),
  } satisfies Pick<WorkspaceGoes, "now" | "openFile" | "showScope">;

  const watchTitles = installPageEditorHost({
    ...pageData(wire, { fetch: upload, onSessionEnd: nothing, origin: ORIGIN }),
    goes,
    queryClient,
    frame,
  });

  return { goes, queryClient, stop: watchTitles(), watchTitles, frame };
};

const refused = async () => await Promise.resolve(new Response(null, { status: 500 }));

describe("the page's editor host", () => {
  it("answers an embedded file's blocks as the workspace holds them, and none for a file it lacks", async () => {
    await client.workspace.files.create({
      blocks: [{ block: paragraph, section: "note" }],
      parentId: null,
      id: PLANS,
      savedAt: 1_700_000_000_000,
      title: "Plans",
    });
    install(refused);

    assert.deepStrictEqual(await getEditorHostIo().readFileBlocks(PLANS), [paragraph]);
    assert.strictEqual(await getEditorHostIo().readFileBlocks(GONE), null);
  });

  it("keeps a pasted file by sending it up first, and answers the sha it went under", async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    install(fake.device("paste").transport.fetch);

    assert.deepStrictEqual(await getEditorHostIo().keepBlob(bytes, "image/png"), {
      sha: fileSha(bytes),
    });
    assert.deepStrictEqual(fake.uploads, [fileSha(bytes)]);
  });

  it("syncs a note's body with the workspace, saving typing, and says a file never held is missing", async () => {
    const id = fake.seed.file({ title: "Minutes" }, held("Read here."));
    install(refused);
    const { notes } = getEditorHostIo();
    const empty = docOfState(null);
    const opened = await notes.sync(id, stateOfDoc(empty), vectorOfDoc(empty));
    assert.ok("update" in opened);
    const doc = docOfState(opened.update);
    assert.deepStrictEqual(bodyOfDoc(doc).blocks, held("Read here."));
    layBlocksOnDoc(doc, held("Typed here."));

    assert.partialDeepStrictEqual(
      await notes.sync(id, updateSince(doc, opened.vector), vectorOfDoc(doc)),
      { kind: "synced" },
    );
    assert.deepStrictEqual(fake.file(id)?.blocks, held("Typed here."));
    assert.deepStrictEqual(await notes.sync(GONE, stateOfDoc(empty), vectorOfDoc(empty)), {
      kind: "missing",
    });
  });

  it("tells a note when its row moves, as the workspace's changes read it again", async () => {
    const id = fake.seed.file({ title: "Minutes" }, held("One."));
    const { queryClient } = install(refused);
    const { notes } = getEditorHostIo();
    const heard = mock.fn();
    const stop = notes.follow(id, heard);
    const file = workspaceQueries(wire).file(id);
    await queryClient.query(file);
    await client.workspace.files.delete({ ids: [id] });
    await queryClient.invalidateQueries({ queryKey: file.queryKey });

    await waitFor(() => {
      assert.ok(heard.mock.callCount() >= 1);
    });
    stop();
  });

  it("is offline the moment the browser says so", () => {
    install(refused);
    const { notes } = getEditorHostIo();
    let heard = 0;

    const stop = notes.reach.subscribe(() => {
      heard += 1;
    });

    assert.strictEqual(notes.reach.get(), true);
    onlineManager.setOnline(false);
    assert.strictEqual(notes.reach.get(), false);
    onlineManager.setOnline(true);
    stop();
    assert.strictEqual(heard, 2);
  });

  it("opens the file a link names", () => {
    const { goes } = install(refused);

    getEditorHostIo().openFile(PLANS);

    assert.deepStrictEqual(
      goes.openFile.mock.calls.map(({ arguments: args }) => args),
      [[PLANS]],
    );
  });

  it("quotes a passage asked about in the tab's composer, on the panel's Agent tab", () => {
    const { frame } = install(refused);

    getEditorHostActions().agent.askAboutSelection("the passage");

    const { composer, panelTab } = frame.store.getState();
    assert.strictEqual(composer.text, "> the passage\n\n");
    assert.strictEqual(panelTab, "agent");
  });

  it("makes a note in the folder of the file open now, as its view read it", async () => {
    const parentId = fake.seed.folder("Reading");
    const article = fake.seed.file({ parentId, title: "An article" });
    const { queryClient } = install(refused, article);
    await queryClient.query(workspaceQueries(wire).file(article));

    const id = await getEditorHostActions().files.createNote({ blocks: [], title: "Cut" });

    await waitFor(() => {
      assert.partialDeepStrictEqual(fake.file(id)?.fields, { parentId, title: "Cut" });
    });
  });

  it("hands the editor the workspace's titles as the page's query of them answers", async () => {
    const id = fake.seed.file({ title: "Quarterly plan" });
    const { queryClient, stop, watchTitles } = install(refused);

    await waitFor(() => {
      assert.strictEqual(workspaceTitles.getState()?.byId.get(id), "Quarterly plan");
    });

    stop();
    queryClient.setQueryData(workspaceQueries(wire).titles().queryKey, {
      folders: [],
      targets: [],
    });
    assert.strictEqual(workspaceTitles.getState()?.byId.get(id), "Quarterly plan");
    const stopAgain = watchTitles();
    assert.strictEqual(workspaceTitles.getState()?.byId.has(id), false);
    stopAgain();
  });
});
