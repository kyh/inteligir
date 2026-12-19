import { randomUUID } from "node:crypto";

import { paragraph } from "@repo/contract/test-support/workspace-items.test-utils";
import { agentPreference } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "../jobs/job-kinds.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { readItem } from "../workspace/workspace-rows.ts";
import { sealTurnSet } from "../workspace/turn-sets.ts";
import { createFolder, workspaceAs, personalWorkspace } from "../test-support/workspace.fixture.ts";
import { autoFileRun, suggestFiling } from "./auto-file-run.ts";
import type { FilingAnswer, FilingAsk } from "./filing-ask.ts";

const SETTLED_MS = 60_000;

const FACTS = { author: null, description: null, lang: null, published: null, site: null };

const pageSave = (url: string, words: string) => ({
  article: [paragraph(`p-${mintWorkspaceId(Date.now())}`, words)],
  coverSha: null,
  facts: FACTS,
  id: mintWorkspaceId(Date.now()),
  parentId: null,
  savedAt: Date.now(),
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
  const { accountId, workspace } = await personalWorkspace();
  const recipes = await createFolder(workspace, "Recipes");
  await createFolder(workspace, "Reading");

  return { accountId, workspace, recipes };
};

dbSuite("filing a saved page", () => {
  it("files it in a folder the workspace has and sums it up", async () => {
    const { accountId, workspace, recipes } = await kitchen();

    const { item } = await workspace.items.save(
      pageSave("https://example.com/miso", "Whisk miso into hot dashi and add tofu."),
    );

    const { asked, filer: answered } = filer({
      folder: "Recipes",
      summary: "  A quick miso soup.\n\nDashi, miso and tofu. ",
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
      },
    });
  });

  it("keeps where the person filed it meanwhile, and a folder nobody made leaves it in no folder", async () => {
    const { accountId, workspace } = await kitchen();
    const reading = await createFolder(workspace, "Later");
    const filed = await workspace.items.save(pageSave("https://example.com/filed", "Soup."));
    const loose = await workspace.items.save(pageSave("https://example.com/loose", "Soup."));
    await workspace.items.organize({ ids: [filed.item.id], parent: { id: reading } });

    const { filer: answered } = filer({ folder: "Soups", summary: "Soup." });
    await drainedWith(accountId, autoFileRun(answered));

    assert.partialDeepStrictEqual(await readItem(db, accountId, filed.item.id), {
      fields: { parentId: reading },
    });
    assert.partialDeepStrictEqual(await readItem(db, accountId, loose.item.id), {
      fields: { description: "Soup.", parentId: null },
    });
  });

  it("leaves a page the agent saved for Undo to take back once it is filed", async () => {
    const { accountId, workspace, recipes } = await kitchen();
    const threadId = randomUUID();
    const turn = workspaceAs({ accountId, actor: { kind: "agent", threadId, turn: 1 } });
    const { item } = await turn.items.save(pageSave("https://example.com/agent", "Soup."));
    await sealTurnSet(db, accountId, { threadId, turn: 1 }, Date.now());
    const { filer: answered } = filer({ folder: "Recipes", summary: "Soup." });
    await drainedWith(accountId, autoFileRun(answered));
    assert.partialDeepStrictEqual(await readItem(db, accountId, item.id), {
      fields: { description: "Soup.", parentId: recipes },
    });

    assert.partialDeepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      kept: [],
      reverted: [item.id],
    });
    const undone = await readItem(db, accountId, item.id);
    assert.notStrictEqual(undone?.fields.deletedAt ?? null, null);
  });

  it("suggests where a page belongs before it is saved, from the same folders and rules", async () => {
    const { accountId, recipes } = await kitchen();

    const { asked, filer: answered } = filer({
      folder: "Recipes",
      summary: "Soup.",
    });

    const suggestion = await suggestFiling(
      accountId,
      { kind: "link", text: "Whisk miso.", title: "Miso soup", url: "https://example.com/new" },
      answered,
    );

    assert.deepStrictEqual(suggestion, { parentId: recipes });
    assert.partialDeepStrictEqual(asked, [
      { folders: ["Reading", "Recipes"], text: "Whisk miso.", title: "Miso soup" },
    ]);
  });

  it("suggests nothing while the agent is off, or when the model can't answer", async () => {
    const { accountId } = await kitchen();

    const subject = { kind: "link", text: "", title: "Soup", url: null } satisfies Parameters<
      typeof suggestFiling
    >[1];

    assert.deepStrictEqual(await suggestFiling(accountId, subject, failing), {
      parentId: null,
    });

    await db.insert(agentPreference).values({ accountId, enabled: false });
    const { asked, filer: answered } = filer({ folder: "Recipes", summary: "" });

    assert.deepStrictEqual(await suggestFiling(accountId, subject, answered), {
      parentId: null,
    });
    assert.deepStrictEqual(asked, []);
  });

  it("asks nothing of an account whose agent is off", async () => {
    const { accountId, workspace } = await kitchen();
    await db.insert(agentPreference).values({ accountId, enabled: false });
    const { item } = await workspace.items.save(pageSave("https://example.com/off", "Soup."));
    const { asked, filer: answered } = filer({ folder: "Recipes", summary: "Soup." });

    await drainedWith(accountId, autoFileRun(answered));

    assert.deepStrictEqual(asked, []);
    assert.partialDeepStrictEqual(await readItem(db, accountId, item.id), {
      fields: { description: null, parentId: null },
    });
  });
});
