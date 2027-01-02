import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { createRouterClient } from "@orpc/server";
import { saveEdit } from "@repo/vault-sync/save-edit";

import { personId } from "../test-support/auth-requests.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { signedInSession } from "../test-support/session.fixture.ts";
import { vaultRouter } from "./vault-router.ts";
import {
  createNote,
  deleteNote,
  editNote,
  keepPage,
  listNotes,
  moveNote,
  readNote,
  searchNotes,
} from "./notes.ts";
import { changeVault, removeVault, vaultRevision } from "./vault-store.ts";

const pathsOf = (hits: readonly { readonly path: string }[]) => hits.map(({ path }) => path);

describe("notes", () => {
  startFromEmptyDatabase();

  let owner = "";

  before(async () => {
    owner = await personId();
  });

  const vaultOf = async (files: Readonly<Record<string, string>>) => {
    await removeVault(owner);

    for (const [path, text] of Object.entries(files)) {
      // oxlint-disable-next-line no-await-in-loop -- the order they are written in is the test's
      await changeVault(owner, (vault) => vault.putText(path, text));
    }
  };

  const read = async (path: string) => {
    const { text } = await readNote(owner, path, 0);

    return text;
  };

  const versionOf = async (path: string) => {
    const { version } = await readNote(owner, path, 0);

    return version;
  };

  const paths = async () => {
    const { files } = await listNotes(owner, "", 1000);

    return files.map(({ path }) => path).toSorted();
  };

  const search = async (query: string, folder = "") =>
    await searchNotes(owner, { folder, limit: 10, query });

  const countHits = async (query: string, folder = "") => {
    const hits = await search(query, folder);

    return hits.length;
  };

  it("replace the passages an edit names and nothing else", async () => {
    await vaultOf({ "Costs.md": "Total: X\n", "Garden.md": "# Garden\n\n- soil\n- seeds\n" });

    const { version } = await editNote(owner, "Garden.md", {
      edits: [
        { newText: "- good soil", oldText: "- soil" },
        { newText: "- water\n", oldText: "" },
      ],
      version: await versionOf("Garden.md"),
    });

    assert.strictEqual(await read("Garden.md"), "# Garden\n\n- good soil\n- seeds\n- water\n");
    assert.strictEqual(await versionOf("Garden.md"), version);

    await editNote(owner, "Costs.md", {
      edits: [{ newText: "$& $1", oldText: "X" }],
      version: await versionOf("Costs.md"),
    });

    assert.strictEqual(await read("Costs.md"), "Total: $& $1\n");
  });

  it("refuse an edit once the note changed, and leave that change alone", async () => {
    await vaultOf({ "Garden.md": "soil\n" });
    const version = await versionOf("Garden.md");
    await editNote(owner, "Garden.md", {
      edits: [{ newText: "soil and sand", oldText: "soil" }],
      version,
    });

    await assert.rejects(
      editNote(owner, "Garden.md", { edits: [{ newText: "clay", oldText: "soil" }], version }),
      /changed since you read it/u,
    );

    assert.strictEqual(await read("Garden.md"), "soil and sand\n");
  });

  it("take one of two edits made at once from the same version", async () => {
    await vaultOf({ "Garden.md": "soil\n" });
    const version = await versionOf("Garden.md");

    const results = await Promise.allSettled(
      ["clay", "sand"].map(
        async (newText) =>
          await editNote(owner, "Garden.md", { edits: [{ newText, oldText: "soil" }], version }),
      ),
    );

    assert.deepStrictEqual(results.map(({ status }) => status).toSorted(), [
      "fulfilled",
      "rejected",
    ]);
  });

  it("keep every one of several changes made at once", async () => {
    await vaultOf({ "Garden.md": "soil\n" });
    const names = Array.from({ length: 8 }, (_, index) => `Note ${String(index)}.md`);
    await Promise.all(names.map(async (name) => await createNote(owner, name, name)));

    assert.deepStrictEqual(await paths(), ["Garden.md", ...names]);
    assert.strictEqual(await vaultRevision(owner), 1 + names.length);
  });

  it("refuse an edit whose passage is gone or is there twice, and change nothing", async () => {
    await vaultOf({ "List.md": "one\ntwo\ntwo\n" });
    const version = await versionOf("List.md");

    for (const [oldText, why] of [
      ["three", /doesn't hold/u],
      ["two", /2 times/u],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- each must leave the note as the last found it
      await assert.rejects(
        editNote(owner, "List.md", {
          edits: [
            { newText: "1", oldText: "one" },
            { newText: "x", oldText },
          ],
          version,
        }),
        why,
      );
    }

    assert.strictEqual(await read("List.md"), "one\ntwo\ntwo\n");
  });

  it("take an edit made on a page, and merge it with what changed meanwhile", async () => {
    await vaultOf({ "Garden.md": "soil\r\nseeds\r\nwater\r\n" });
    const session = { ...signedInSession, user: { ...signedInSession.user, id: owner } };
    const site = createRouterClient(vaultRouter, { context: { session } }).notes;
    const opened = await readNote(owner, "Garden.md", 0);

    const saved = async (edited: string) => {
      const { path } = await saveEdit(site, { edited, from: "site", opened, path: "Garden.md" });

      return path;
    };

    assert.strictEqual(await saved("good soil\nseeds\nwater\n"), "Garden.md");
    assert.strictEqual(await read("Garden.md"), "good soil\r\nseeds\r\nwater\r\n");
    assert.strictEqual(await saved("soil\nseeds\nrain\n"), "Garden.md");
    assert.strictEqual(await read("Garden.md"), "good soil\r\nseeds\r\nrain\r\n");

    const first = await saved("bad soil\nseeds\nwater\n");
    const second = await saved("no soil\nseeds\nwater\n");
    assert.match(first, /^Garden \(conflict from site \d{4}-\d\d-\d\d\)\.md$/u);
    assert.strictEqual(await read(second), "no soil\r\nseeds\r\nwater\r\n");
    assert.strictEqual(await read("Garden.md"), "good soil\r\nseeds\r\nrain\r\n");
  });

  it("refuse a name that is taken, whatever its case, by a file or a folder", async () => {
    await vaultOf({ "Projects/Garden.md": "soil", "Projects/Shed.md": "wood" });

    await assert.rejects(createNote(owner, "Projects/garden.md", ""), /already exists/u);
    await assert.rejects(moveNote(owner, "Projects/Shed.md", "Projects/GARDEN.md"), /exists/u);
    await assert.rejects(createNote(owner, "Projects/Garden.md/Soil.md", ""), /is a file/u);
    await assert.rejects(
      moveNote(owner, "Projects/Shed.md", "Projects/Shed.png"),
      /another kind of file/u,
    );
  });

  it("have one name and are found in any case, whatever the alphabet", async () => {
    await vaultOf({ "Été.md": "Une ÉCOLE à Αθήνα", "Fall.md": "a School" });

    await assert.rejects(createNote(owner, "été.md", ""), /already exists/u);
    assert.strictEqual(await countHits("école ΑΘΉΝΑ"), 1);
    assert.strictEqual(await countHits("ÉTÉ"), 1);
    assert.strictEqual(await countHits("SCHOOL"), 1);
  });

  it("go into the folder that differs only in case, as on a Mac", async () => {
    await vaultOf({ "Projects/Garden.md": "soil" });

    const { path } = await createNote(owner, "projects/Shed", "");
    assert.strictEqual(path, "Projects/Shed.md");
  });

  it("can change the case of their name", async () => {
    await vaultOf({ "garden.md": "soil" });
    await moveNote(owner, "garden.md", "Garden.md");

    assert.deepStrictEqual(await paths(), ["Garden.md"]);
    assert.strictEqual(await read("Garden.md"), "soil");
  });

  it("are gone once deleted, and their name is free again", async () => {
    await vaultOf({ "Garden.md": "soil" });
    await deleteNote(owner, "Garden.md");

    assert.deepStrictEqual(await paths(), []);
    await assert.rejects(readNote(owner, "Garden.md", 0), /no "Garden.md"/u);
    await assert.rejects(deleteNote(owner, "Garden.md"), /no "Garden.md"/u);
    await createNote(owner, "garden.md", "clay");
    assert.deepStrictEqual(await paths(), ["garden.md"]);
  });

  it("are read in parts when long, and refused when too long to sync", async () => {
    await vaultOf({ "Long.md": "a".repeat(250_000) });
    const first = await readNote(owner, "Long.md", 0);
    assert.strictEqual(first.next, 200_000);
    const rest = await readNote(owner, "Long.md", first.next);
    assert.strictEqual(rest.next, null);
    assert.strictEqual(rest.text.length, 50_000);

    await assert.rejects(createNote(owner, "Huge.md", "é".repeat(1_000_001)), /at most/u);
    await assert.rejects(createNote(owner, "Nul.md", "a\0b"), /can't/u);
  });

  it("are found when their name and text together hold every word, the best first", async () => {
    await vaultOf({
      "Diary/Monday.md": "Worked on the garden.\nNo plans yet.",
      "Diary/Tuesday.md": "Only the garden.",
      "Garden plans.md": "soil",
      "Long.md": `${"a ".repeat(500)}needle${" b".repeat(500)}`,
      "Percent.md": "100% sure_thing",
    });

    assert.deepStrictEqual(await search("GARDEN plans"), [
      { lines: [], path: "Garden plans.md" },
      { lines: ["Worked on the garden.", "No plans yet."], path: "Diary/Monday.md" },
    ]);

    assert.strictEqual(await countHits("garden", "Diary"), 2);
    assert.strictEqual(await countHits("garden", "Dia"), 0);
    assert.strictEqual(await countHits("0% sure_"), 1);
    assert.deepStrictEqual(await search(" "), []);

    const [hit] = await search("needle");
    assert.match(hit?.lines[0] ?? "", /needle/u);
    assert.ok((hit?.lines[0]?.length ?? 0) <= 200);
  });

  it("are found by a question before a long note that holds its words far apart", async () => {
    const filler = "Nothing of note was said here. ".repeat(100);

    await vaultOf({
      "Compost.md": "---\ntags: [soil]\n---\nHow to turn waste into soil.",
      "Talk.md": `soil soil soil ${filler}\n\nturn turn turn ${filler}\n\nhow to waste ${filler}`,
    });

    const hits = await search("how to turn waste into soil");
    assert.deepStrictEqual(pathsOf(hits), ["Compost.md"]);
    assert.deepStrictEqual(pathsOf(await search("turn soil")), ["Compost.md", "Talk.md"]);
    assert.deepStrictEqual(await search("tags soil"), [
      { lines: ["tags: [soil]", "How to turn waste into soil."], path: "Compost.md" },
    ]);
  });

  it("keep a page once, its images beside it, and fill one saved as its link alone", async () => {
    await vaultOf({ "bookmarks/A page.md": "mine" });
    const url = "https://a.example/plans?utm_source=x";
    const page = { article: "", images: [], tags: ["soil"], title: "A page", url };
    const image = { bytes: Buffer.from("webp"), name: "0123456789abcdef.webp" };

    const saved = await keepPage(owner, page);
    assert.deepStrictEqual(saved, { created: true, path: "bookmarks/A page 2.md" });
    assert.match(
      await read(saved.path),
      /^---\nurl: https:\/\/a\.example\/plans\ntitle: A page\n/u,
    );

    const full = { ...page, article: "![](images/0123456789abcdef.webp)", images: [image] };
    assert.deepStrictEqual(await keepPage(owner, full), { created: false, path: saved.path });
    assert.match(await read(saved.path), /---\n\n!\[\]\(images\//u);
    const held = await paths();
    assert.ok(held.includes("bookmarks/images/0123456789abcdef.webp"));

    const kept = await versionOf(saved.path);
    await keepPage(owner, { ...full, article: "Other words." });
    assert.strictEqual(await versionOf(saved.path), kept);
    await assert.rejects(readNote(owner, "bookmarks/images/0123456789abcdef.webp", 0), /image/u);
  });
});
