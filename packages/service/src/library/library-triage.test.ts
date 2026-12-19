import { randomUUID } from "node:crypto";

import { paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { createFolder, personalLibrary } from "../test-support/library.fixture.ts";
import { mintLibraryId } from "./library-ids.ts";

const titlesOf = (page: { readonly items: readonly { readonly card: { title: string } }[] }) =>
  page.items.map(({ card }) => card.title);

dbSuite("bulk item selection", () => {
  it("organizes once in request order and refuses a foreign item before creating its destination", async () => {
    const { library } = await personalLibrary();
    const other = await personalLibrary();
    const foreign = await createFolder(other.library, "Private");
    const first = await createFolder(library, "First");
    const second = await createFolder(library, "Second");

    await assert.rejects(
      library.items.organize({ ids: [first, foreign], parent: { path: "New" } }),
      { code: "NOT_FOUND" },
    );
    const refused = await library.listing.scopes();
    assert.strictEqual(refused.containers.length, 2);
    const move = { ids: [second, first, second], opId: randomUUID(), parent: { path: "New" } };
    const answer = await library.items.organize(move);
    assert.deepStrictEqual(
      answer.items.map(({ id }) => id),
      [second, first],
    );
    assert.deepStrictEqual(await library.items.organize(move), answer);
    const moved = await library.listing.scopes();
    assert.strictEqual(moved.containers.length, 3);
  });

  it("deletes overlapping trees once and reports only missing selections on restore", async () => {
    const { library } = await personalLibrary();
    const other = await personalLibrary();
    const foreign = await createFolder(other.library, "Private");
    const root = await createFolder(library, "Root");
    const child = await createFolder(library, "Child", { parentId: root });
    const list = await createFolder(library, "List", { kind: "list", parentId: child });
    const missing = randomUUID();
    const ids = [child, foreign, root, child, missing, foreign];
    assert.deepStrictEqual(await library.items.delete({ ids }), {
      deleted: [child, root, list],
      missing: [foreign, missing],
    });
    assert.deepStrictEqual(await library.items.restore({ ids: [...ids, list] }), {
      addressHeld: [],
      missing: [foreign, missing],
      restored: [root, child, list].toSorted(),
    });
    const untouched = await other.library.items.row({ id: foreign });
    assert.strictEqual(untouched.fields.deletedAt, null);
  });
});

dbSuite("tag moves and listing filters", () => {
  it("renames a tag with its nested tags and its #tags in text, merges into one held, and deletes one", async () => {
    const { library } = await personalLibrary();

    const { item } = await library.items.createNote({
      markdown: "Read #work later, see #work/clients and `#work` in code.",
      tags: ["Work", "home"],
      title: "Plan",
    });

    await library.items.createNote({ markdown: "Other", tags: ["job"], title: "Other" });

    assert.deepStrictEqual(await library.tags.rename({ from: "work", to: "job" }), { items: 1 });

    const renamed = await library.items.read({ id: item.id });
    assert.deepStrictEqual(renamed.fields.tags.toSorted(), ["home", "job"]);
    assert.match(
      renamed.view.markdown,
      /Read #job later, see #job\/clients and `#work` in code\./u,
    );

    const scopes = await library.listing.scopes();
    const tags = scopes.tags.map(({ items, tag }) => `${tag} ${String(items)}`);

    assert.deepStrictEqual(tags.toSorted(), ["home 1", "job 2", "job/clients 1"]);

    assert.deepStrictEqual(await library.tags.remove({ tag: "job" }), { items: 2 });
    const removed = await library.items.read({ id: item.id });
    assert.deepStrictEqual(removed.fields.tags.toSorted(), ["home"]);
    assert.match(removed.view.markdown, /Read job later, see #job\/clients/u);
  });

  it("filters a listing by site, highlights and how recently it was saved", async () => {
    const { library } = await personalLibrary();
    await library.items.saveLink({ title: "Repo", url: "https://github.com/a" });
    await library.items.saveLink({
      savedAt: Date.now() - 40 * 86_400_000,
      title: "Old repo",
      url: "https://gist.github.com/b",
    });

    const id = mintLibraryId(Date.now());
    await library.items.create({
      blocks: [
        { block: paragraph("p1", "plain"), section: "note" },
        {
          block: { children: [{ highlight: true, text: "marked" }], id: "p2", type: "p" },
          section: "note",
        },
      ],
      id,
      parentId: null,
      savedAt: Date.now(),
      tags: [],
      title: "Marked",
    });

    const all = { limit: 50, scope: { kind: "all" } } as const;
    assert.deepStrictEqual(
      titlesOf(await library.listing.page({ ...all, filter: { site: "github.com" } })),
      ["Repo", "Old repo"],
    );
    assert.deepStrictEqual(
      titlesOf(
        await library.listing.page({
          ...all,
          filter: { savedWithin: "month", site: "github.com" },
        }),
      ),
      ["Repo"],
    );
    assert.deepStrictEqual(
      titlesOf(await library.listing.page({ ...all, filter: { highlighted: true } })),
      ["Marked"],
    );
  });
});
