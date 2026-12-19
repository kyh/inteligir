import { randomUUID } from "node:crypto";

import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { agentPreference } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { drainJobs } from "../jobs/drain-jobs.ts";
import { JOB_RUNS, leasedRun } from "../jobs/job-kinds.ts";
import { createFolder, personalWorkspace, workspaceAs } from "../test-support/workspace.fixture.ts";
import { sealTurnSet } from "../workspace/turn-sets.ts";
import { mintWorkspaceId } from "../workspace/workspace-ids.ts";
import { readFile } from "../workspace/workspace-rows.ts";
import type { AutofillAnswer, AutofillAsk } from "./autofill-ask.ts";
import { autofillRun } from "./autofill-run.ts";

const SETTLED_MS = 60_000;

const FACTS = { author: null, description: null, lang: null, published: null, site: null };

type Workspace = Awaited<ReturnType<typeof personalWorkspace>>["workspace"];

const pageSave = (url: string, words: string, parentId: string | null = null) => ({
  article: [paragraph(`p-${mintWorkspaceId(Date.now())}`, words)],
  coverSha: null,
  facts: FACTS,
  id: mintWorkspaceId(Date.now()),
  parentId,
  savedAt: Date.now(),
  title: "Ten-minute miso soup",
  url,
});

const filler = (answer: AutofillAnswer) => {
  const asked: AutofillAsk[] = [];

  return {
    asked,
    filler: async (ask: AutofillAsk) => {
      asked.push(ask);

      return await Promise.resolve(answer);
    },
  };
};

const drainedWith = async (accountId: string, run: ReturnType<typeof autofillRun>) =>
  await drainJobs({
    accountId,
    budgetMs: 10_000,
    clock: () => Date.now() + SETTLED_MS,
    runs: { ...JOB_RUNS, autofill: leasedRun(run) },
  });

const withFillers = async (workspace: Workspace, folderId: string | null) => {
  await workspace.properties.save({
    name: "Summary",
    property: {
      autofill: { folderId, prompt: "Two sentences on what it is." },
      name: "Summary",
      type: "text",
    },
  });
  await workspace.properties.save({
    name: "Topic",
    property: {
      autofill: { folderId: null, prompt: "What it's about." },
      name: "Topic",
      options: [
        { color: "green", name: "Cooking" },
        { color: "blue", name: "Travel" },
      ],
      type: "select",
    },
  });
};

dbSuite("properties that fill themselves", () => {
  it("fills empty ones from the file's text, picking only options the property has", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const recipes = await createFolder(workspace, "Recipes");
    await withFillers(workspace, recipes);

    const { file } = await workspace.files.save(
      pageSave("https://example.com/miso", "Whisk miso into hot dashi.", recipes),
    );

    const loose = await workspace.files.save(pageSave("https://example.com/loose", "Soup."));

    const { asked, filler: answered } = filler(
      new Map([
        ["Summary", "  A quick miso soup.\n\nDashi and tofu. "],
        ["Topic", "cooking"],
      ]),
    );

    assert.partialDeepStrictEqual(await drainedWith(accountId, autofillRun(answered)), {
      failed: 0,
    });

    const miso = asked.find(({ url }) => url === "https://example.com/miso");
    assert.deepStrictEqual(
      miso?.wanted.map(({ name }) => name),
      ["Summary", "Topic"],
    );
    assert.ok((miso?.text ?? "").includes("Whisk miso"));

    const other = asked.find(({ url }) => url === "https://example.com/loose");
    assert.deepStrictEqual(
      other?.wanted.map(({ name }) => name),
      ["Topic"],
    );

    assert.partialDeepStrictEqual(await readFile(db, accountId, file.id), {
      fields: { properties: { Summary: "A quick miso soup. Dashi and tofu.", Topic: "Cooking" } },
    });
    assert.partialDeepStrictEqual(await readFile(db, accountId, loose.file.id), {
      fields: { properties: { Topic: "Cooking" } },
    });
  });

  it("keeps a value the person set, and drops options the property doesn't have", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await withFillers(workspace, null);
    const { file } = await workspace.files.save(pageSave("https://example.com/mine", "Soup."));

    await workspace.write({
      fileId: file.id,
      ops: [{ key: "Summary", op: "property", value: "Mine." }],
    });

    const { filler: answered } = filler(
      new Map([
        ["Summary", "Theirs."],
        ["Topic", "Gardening"],
      ]),
    );

    await drainedWith(accountId, autofillRun(answered));

    const filled = await readFile(db, accountId, file.id);
    assert.strictEqual(filled?.fields.properties.Summary, "Mine.");
    assert.strictEqual(filled?.fields.properties.Topic, undefined);
  });

  it("lets Undo take back a page the agent saved after it filled", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await withFillers(workspace, null);
    const threadId = randomUUID();
    const turn = workspaceAs({ accountId, actor: { kind: "agent", threadId, turn: 1 } });
    const { file } = await turn.files.save(pageSave("https://example.com/agent", "Soup."));
    await sealTurnSet(db, accountId, { threadId, turn: 1 }, Date.now());
    const { filler: answered } = filler(new Map([["Topic", "Cooking"]]));
    await drainedWith(accountId, autofillRun(answered));

    assert.partialDeepStrictEqual(await workspace.agent.undo({ threadId, turn: 1 }), {
      kept: [],
      reverted: [file.id],
    });
  });

  it("asks nothing of an account whose agent is off", async () => {
    const { accountId, workspace } = await personalWorkspace();
    await withFillers(workspace, null);
    await db.insert(agentPreference).values({ accountId, enabled: false });
    await workspace.files.save(pageSave("https://example.com/off", "Soup."));
    const { asked, filler: answered } = filler(new Map([["Topic", "Cooking"]]));

    await drainedWith(accountId, autofillRun(answered));

    assert.deepStrictEqual(asked, []);
  });
});
