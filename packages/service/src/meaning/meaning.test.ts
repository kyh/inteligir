import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { getVaultDb } from "@repo/db/drizzle-client";
import { meaning, notePassage } from "@repo/db/drizzle-schema-vault";
import { createRouterClient } from "@orpc/server";
import { eq } from "drizzle-orm";

import { deferBackgroundWith } from "../background.ts";
import { env } from "../env.ts";
import { personId } from "../test-support/auth-requests.test-utils.ts";
import { startFromEmptyDatabase } from "../test-support/db-suite.test-utils.ts";
import { startFakeModel } from "../test-support/fake-model.test-utils.ts";
import { createAccessKey } from "../vault/access-keys.ts";
import { deviceRouter } from "../vault/device-router.ts";
import { createNote, deleteNote, editNote, moveNote, readNote } from "../vault/notes.ts";
import { removeVault } from "../vault/vault-store.ts";
import { readNotes } from "./read-notes.ts";

const pathsOf = (found: readonly { readonly path: string }[]) => found.map(({ path }) => path);

describe("search by meaning", () => {
  startFromEmptyDatabase();

  let model: Awaited<ReturnType<typeof startFakeModel>>;
  let owner = "";
  let key = "";
  const started: Promise<void>[] = [];

  const device = () =>
    createRouterClient(deviceRouter, {
      context: { headers: new Headers({ authorization: `Bearer ${key}` }) },
    });

  const search = async (query: string, folder = "") => {
    const { hits } = await device().notes.search({ folder, query });

    return hits;
  };

  const related = async (path: string) => await device().notes.related({ path });

  const finishReading = async () => {
    await Promise.all(started.splice(0));
    await readNotes(owner);
  };

  before(async () => {
    deferBackgroundWith((task) => {
      started.push(task());
    });
    model = await startFakeModel({ port: Number(new URL(env.AI_GATEWAY_STAND_IN ?? "").port) });
    owner = await personId();
    key = await createAccessKey(owner, "sync", "Laptop");

    await createNote(owner, "Garden/Loam", "Loam drains well.");
    await createNote(owner, "Garden/Beds", "Turn the soil in spring.");
    await createNote(owner, "Kitchen/Bread", "---\ntags: [food]\n---\nFeed the sourdough daily.");
  });

  after(async () => {
    await Promise.all(started);
    await model.close();
  });

  it("sends nothing to the model until it is turned on", async () => {
    assert.deepStrictEqual(pathsOf(await search("earth")), []);
    await assert.rejects(related("Garden/Loam.md"), /Search by meaning is off/u);
    assert.deepStrictEqual(model.asked, []);
  });

  it("finds a note by what it means, once on, and still by its words", async () => {
    await device().meaning.turn({ on: true });
    await finishReading();
    assert.deepStrictEqual(await device().meaning.overview(), {
      notes: 3,
      on: true,
      problem: null,
      read: 3,
    });
    assert.ok(model.asked.includes("Kitchen/Bread\n\nFeed the sourdough daily."));

    assert.deepStrictEqual(pathsOf(await search("earth")).toSorted(), [
      "Garden/Beds.md",
      "Garden/Loam.md",
    ]);
    assert.deepStrictEqual(await search("loaf"), [
      { lines: ["Feed the sourdough daily."], path: "Kitchen/Bread.md" },
    ]);
    assert.deepStrictEqual(pathsOf(await search("earth", "Kitchen")), []);
    assert.deepStrictEqual(pathsOf(await search("daily")), ["Kitchen/Bread.md"]);
  });

  it("finds the notes related to a note, never itself", async () => {
    await createNote(owner, "Garden/Soil", "soil");
    await finishReading();

    const anotherReads = async (runningUntil: Date | null) => {
      await getVaultDb(owner).update(meaning).set({ runningUntil });
    };

    await anotherReads(new Date(Date.now() + 60_000));
    await createNote(owner, "Garden/Earth", "earth");
    const early = await related("Garden/Soil.md");
    await anotherReads(null);
    assert.ok(!early.ready);
    assert.ok(!pathsOf(early.notes).includes("Garden/Earth.md"));
    await finishReading();

    const { notes, ready } = await related("Garden/Soil.md");
    assert.ok(ready);
    assert.strictEqual(notes[0]?.path, "Garden/Earth.md");
    assert.ok(!pathsOf(notes).includes("Garden/Soil.md"));
    assert.ok(!pathsOf(notes).includes("Kitchen/Bread.md"));
    await assert.rejects(related("Garden/None.md"), /There is no/u);
  });

  it("leaves out a note about something else that touches on the same thing once", async () => {
    const paths = ["Ground.md", "Beds turned.md", "Walks.md"];
    await createNote(owner, "Ground", "earth");
    await createNote(owner, "Beds turned", "soil");
    await createNote(owner, "Walks", `${"puppy. ".repeat(1200)}\n\n# Soil`);
    await finishReading();

    const { notes } = await related("Ground.md");
    assert.deepStrictEqual(
      pathsOf(notes).filter((path) => paths.includes(path)),
      ["Beds turned.md"],
    );

    await Promise.all(paths.map(async (path) => await deleteNote(owner, path)));
    await finishReading();
  });

  it("follows a note that is edited, moved or deleted, and reads no other again", async () => {
    model.asked.length = 0;
    const { version } = await readNote(owner, "Garden/Beds.md", 0);

    await editNote(owner, "Garden/Beds.md", {
      edits: [{ newText: "Walk the hound", oldText: "Turn the soil in spring" }],
      version,
    });
    await finishReading();
    assert.deepStrictEqual(model.asked, ["Garden/Beds\n\nWalk the hound."]);
    assert.deepStrictEqual(pathsOf(await search("puppy")), ["Garden/Beds.md"]);

    await moveNote(owner, "Garden/Beds.md", "Dogs.md");
    await finishReading();
    assert.deepStrictEqual(pathsOf(await search("puppy")), ["Dogs.md"]);

    await deleteNote(owner, "Dogs.md");
    assert.deepStrictEqual(pathsOf(await search("puppy")), []);
    await finishReading();
    assert.strictEqual(await getVaultDb(owner).$count(notePassage), 4);
  });

  it("says why it stopped, searches by words meanwhile, and goes on after", async () => {
    model.failWith(402);
    await createNote(owner, "Pets", "A puppy came home.");
    await finishReading();
    const { notes, problem, read: done } = await device().meaning.overview();
    assert.match(problem ?? "", /check its credits/u);
    assert.deepStrictEqual([notes, done], [5, 4]);
    assert.deepStrictEqual(pathsOf(await search("puppy")), ["Pets.md"]);
    assert.deepStrictEqual(await related("Pets.md"), { notes: [], ready: false });

    await Promise.all(started.splice(0));
    model.failWith(null);
    await finishReading();
    assert.deepStrictEqual(pathsOf(await search("hound")), ["Pets.md"]);
  });

  it("reads a note of many passages whole, and keeps none once turned off meanwhile", async () => {
    const parts = Array.from(
      { length: 120 },
      (_, part) => `Compost ${String(part)} ${"x".repeat(1900)}`,
    );

    await createNote(owner, "Long", parts.join("\n\n"));
    await finishReading();

    const db = getVaultDb(owner);
    assert.strictEqual(await db.$count(notePassage, eq(notePassage.path, "Long.md")), 120);
    const { read: done } = await device().meaning.overview();
    assert.strictEqual(done, 6);

    await createNote(owner, "Late", "Mulch");
    await device().meaning.turn({ on: false });
    await finishReading();
    assert.strictEqual(await db.$count(notePassage), 0);

    await device().meaning.turn({ on: true });
    await deleteNote(owner, "Long.md");
    await deleteNote(owner, "Late.md");
    await finishReading();
  });

  it("forgets all of it once turned off, or once the site's copy is deleted", async () => {
    await device().meaning.turn({ on: false });
    assert.strictEqual(await getVaultDb(owner).$count(notePassage), 0);
    await finishReading();
    assert.deepStrictEqual(pathsOf(await search("hound")), []);

    await device().meaning.turn({ on: true });
    await finishReading();
    assert.strictEqual(await getVaultDb(owner).$count(notePassage), 5);
    await removeVault(owner);
    assert.strictEqual(await getVaultDb(owner).$count(meaning), 0);
  });
});
