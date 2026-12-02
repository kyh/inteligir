import { paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { db } from "@repo/db/drizzle-client";
import { job } from "@repo/db/library-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, eq } from "drizzle-orm";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { it } from "node:test";

import { createFolder, personalLibrary } from "../test-support/library.fixture.ts";
import { mintLibraryId } from "./library-ids.ts";
import { WAKE_RUN } from "./wake-job.ts";

const INBOX = { limit: 50, scope: { kind: "inbox" } } as const;

const titlesOf = (page: { readonly items: readonly { readonly card: { title: string } }[] }) =>
  page.items.map(({ card }) => card.title);

dbSuite("the inbox, tag moves and filing rules", () => {
  it("keeps a save in the inbox until it is done, and wakes a snoozed one when its time comes", async () => {
    const { accountId, library } = await personalLibrary();
    const first = await library.items.saveLink({ title: "First", url: "https://a.test/1" });
    await library.items.saveLink({ title: "Second", url: "https://a.test/2" });
    await library.items.createNote({ markdown: "Mine", title: "Written" });

    assert.deepStrictEqual(titlesOf(await library.listing.page(INBOX)), ["Second", "First"]);
    const counted = await library.listing.scopes();
    assert.strictEqual(counted.inbox, 2);

    const until = Date.now() + 60_000;
    await library.items.organize({ ids: [first.item.id], inbox: { snoozeUntil: until } });
    assert.deepStrictEqual(titlesOf(await library.listing.page(INBOX)), ["Second"]);

    const [wake] = await db
      .select({ payload: job.payload, runAt: job.runAt })
      .from(job)
      .where(and(eq(job.accountId, accountId), eq(job.id, `wake:${first.item.id}`)));

    assert.strictEqual(wake?.runAt, until);

    const payload = WAKE_RUN.payload.parse(wake.payload);
    assert.strictEqual(
      await WAKE_RUN.run(payload, { accountId, attempts: 1, final: false }),
      "done",
    );
    assert.deepStrictEqual(titlesOf(await library.listing.page(INBOX)), ["Second", "First"]);

    await library.items.sweep({
      except: [],
      scope: { kind: "inbox" },
      verb: { inbox: "done", kind: "organize" },
    });
    assert.deepStrictEqual(titlesOf(await library.listing.page(INBOX)), []);
    const emptied = await library.listing.scopes();
    assert.strictEqual(emptied.inbox, 0);
  });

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

  it("files a save from a site into its folder, and tags whatever lands in a folder", async () => {
    const { library } = await personalLibrary();
    const code = await createFolder(library, "Code");
    const inner = await createFolder(library, "Tools", { parentId: code });

    await library.rules.save({
      rule: { id: randomUUID(), kind: "site", parentId: inner, site: "github.com" },
    });
    await library.rules.save({
      rule: { id: randomUUID(), kind: "tag", parentId: code, tag: "dev" },
    });

    const repo = await library.items.saveLink({ url: "https://www.github.com/kyh/inteligir" });
    assert.strictEqual(repo.item.fields.parentId, inner);
    assert.deepStrictEqual(repo.item.fields.tags, ["dev"]);

    const elsewhere = await library.items.saveLink({ url: "https://notgithub.com/x" });
    assert.strictEqual(elsewhere.item.fields.parentId, null);

    const { items } = await library.items.organize({
      ids: [elsewhere.item.id],
      parent: { id: code },
    });

    assert.deepStrictEqual(items[0]?.tags, ["dev"]);

    const { rules } = await library.listing.scopes();
    assert.deepStrictEqual(
      rules.map((rule) => rule.kind),
      ["tag", "site"],
    );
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
