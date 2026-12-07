import { randomUUID } from "node:crypto";

import { paragraph } from "@repo/contract/test-support/library-items.test-utils";
import { agentPreference } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "../jobs/job-kinds.ts";
import { mintLibraryId } from "../library/library-ids.ts";
import { readItem } from "../library/library-rows.ts";
import { sealTurnSet } from "../library/turn-sets.ts";
import { createFolder, libraryAs, personalLibrary } from "../test-support/library.fixture.ts";
import { autoFileRun, suggestFiling } from "./auto-file-run.ts";
import type { FilingAnswer, FilingAsk } from "./filing-ask.ts";

const SETTLED_MS = 60_000;

const FACTS = { author: null, description: null, lang: null, published: null, site: null };

const pageSave = (url: string, words: string) => ({
  article: [paragraph(`p-${mintLibraryId(Date.now())}`, words)],
  coverSha: null,
  facts: FACTS,
  id: mintLibraryId(Date.now()),
  parentId: null,
  savedAt: Date.now(),
  tags: [],
  title: "Ten-minute miso soup",
  url,
});

const failing = async () => {
  await Promise.resolve();
  throw new Error("gateway down");
};

const filer = (answer: FilingAnswer) => {
  const asked: FilingAsk[] = [];

  return {
    asked,
    filer: async (ask: FilingAsk) => {
      asked.push(ask);

      return await Promise.resolve(answer);
    },
  };
};

const drainedWith = async (accountId: string, run: ReturnType<typeof autoFileRun>) =>
  await drainJobs({
    accountId,
    budgetMs: 10_000,
    clock: () => Date.now() + SETTLED_MS,
    runs: { ...JOB_RUNS, "auto-file": leasedRun(run) },
  });

const kitchen = async () => {
  const { accountId, library } = await personalLibrary();
  const recipes = await createFolder(library, "Recipes");
  await createFolder(library, "Reading");
  await library.items.save({
    ...pageSave("https://example.com/tagged", "Bread."),
    tags: ["food"],
  });

  return { accountId, library, recipes };
};

dbSuite("filing a saved page", () => {
  it("files it in a folder the library has, sums it up and adds only tags the library uses", async () => {
    const { accountId, library, recipes } = await kitchen();

    const { item } = await library.items.save(
      pageSave("https://example.com/miso", "Whisk miso into hot dashi and add tofu."),
    );

    const { asked, filer: answered } = filer({
      folder: "Recipes",
      summary: "  A quick miso soup.\n\nDashi, miso and tofu. ",
      tags: ["food", "soup"],
    });

    assert.partialDeepStrictEqual(await drainedWith(accountId, autoFileRun(answered)), {
      failed: 0,
    });

    assert.strictEqual(asked.filter(({ url }) => url === "https://example.com/miso").length, 1);
    assert.partialDeepStrictEqual(
      asked.filter(({ url }) => url === "https://example.com/miso"),
      [
        {
          folders: ["Reading", "Recipes"],
          tags: ["food"],
          title: "Ten-minute miso soup",
          url: "https://example.com/miso",
        },
      ],
    );
    assert.ok((asked.at(-1)?.text ?? "").includes("Whisk miso into hot dashi"));
    assert.partialDeepStrictEqual(await readItem(db, accountId, item.id), {
      fields: {
        description: "A quick miso soup. Dashi, miso and tofu.",
        parentId: recipes,
        tags: ["food"],
      },
    });
  });

  it("keeps where the person filed it meanwhile, and a folder nobody made leaves it in no folder", async () => {
    const { accountId, library } = await kitchen();
    const reading = await createFolder(library, "Later");
    const filed = await library.items.save(pageSave("https://example.com/filed", "Soup."));
    const loose = await library.items.save(pageSave("https://example.com/loose", "Soup."));
    await library.items.organize({ ids: [filed.item.id], parent: { id: reading } });

    const { filer: answered } = filer({ folder: "Soups", summary: "Soup.", tags: [] });
    await drainedWith(accountId, autoFileRun(answered));

    assert.partialDeepStrictEqual(await readItem(db, accountId, filed.item.id), {
      fields: { parentId: reading },
    });
    assert.partialDeepStrictEqual(await readItem(db, accountId, loose.item.id), {
      fields: { description: "Soup.", parentId: null },
    });
  });

  it("adds no tags to a save the person tagged, and files it where they left it", async () => {
    const { accountId, library } = await kitchen();
    const reading = await createFolder(library, "Later");
    await library.items.save({
      ...pageSave("https://example.com/quick", "Pasta."),
      tags: ["weeknight"],
    });

    const { item } = await library.items.save({
      ...pageSave("https://example.com/chosen", "Soup."),
      parentId: reading,
      tags: ["food"],
    });

    const { filer: answered } = filer({ folder: "Recipes", summary: "Soup.", tags: ["weeknight"] });
    await drainedWith(accountId, autoFileRun(answered));

    assert.partialDeepStrictEqual(await readItem(db, accountId, item.id), {
      fields: { description: "Soup.", parentId: reading, tags: ["food"] },
    });
  });

  it("leaves a page the agent saved for Undo to take back once it is filed", async () => {
    const { accountId, library, recipes } = await kitchen();
    const threadId = randomUUID();
    const turn = libraryAs({ accountId, actor: { kind: "agent", threadId, turn: 1 } });
    const { item } = await turn.items.save(pageSave("https://example.com/agent", "Soup."));
    await sealTurnSet(db, accountId, { threadId, turn: 1 }, Date.now());
    const { filer: answered } = filer({ folder: "Recipes", summary: "Soup.", tags: ["food"] });
    await drainedWith(accountId, autoFileRun(answered));
    assert.partialDeepStrictEqual(await readItem(db, accountId, item.id), {
      fields: { description: "Soup.", parentId: recipes },
    });

    assert.partialDeepStrictEqual(await library.agent.undo({ threadId, turn: 1 }), {
      kept: [],
      reverted: [item.id],
    });
    const undone = await readItem(db, accountId, item.id);
    assert.notStrictEqual(undone?.fields.deletedAt ?? null, null);
  });

  it("suggests where a page belongs before it is saved, from the same folders, tags and rules", async () => {
    const { accountId, recipes } = await kitchen();

    const { asked, filer: answered } = filer({
      folder: "Recipes",
      summary: "Soup.",
      tags: ["food", "soup"],
    });

    const suggestion = await suggestFiling(
      accountId,
      { kind: "link", text: "Whisk miso.", title: "Miso soup", url: "https://example.com/new" },
      answered,
    );

    assert.deepStrictEqual(suggestion, { parentId: recipes, tags: ["food"] });
    assert.partialDeepStrictEqual(asked, [
      { folders: ["Reading", "Recipes"], tags: ["food"], text: "Whisk miso.", title: "Miso soup" },
    ]);
  });

  it("suggests nothing while the agent is off, or when the model can't answer", async () => {
    const { accountId } = await kitchen();

    const subject = { kind: "link", text: "", title: "Soup", url: null } satisfies Parameters<
      typeof suggestFiling
    >[1];

    assert.deepStrictEqual(await suggestFiling(accountId, subject, failing), {
      parentId: null,
      tags: [],
    });

    await db.insert(agentPreference).values({ accountId, enabled: false });
    const { asked, filer: answered } = filer({ folder: "Recipes", summary: "", tags: [] });

    assert.deepStrictEqual(await suggestFiling(accountId, subject, answered), {
      parentId: null,
      tags: [],
    });
    assert.deepStrictEqual(asked, []);
  });

  it("asks nothing of an account whose agent is off", async () => {
    const { accountId, library } = await kitchen();
    await db.insert(agentPreference).values({ accountId, enabled: false });
    const { item } = await library.items.save(pageSave("https://example.com/off", "Soup."));
    const { asked, filer: answered } = filer({ folder: "Recipes", summary: "Soup.", tags: [] });

    await drainedWith(accountId, autoFileRun(answered));

    assert.deepStrictEqual(asked, []);
    assert.partialDeepStrictEqual(await readItem(db, accountId, item.id), {
      fields: { description: null, parentId: null },
    });
  });
});
