import { agentPreference } from "@repo/db/agent-schema";
import { db } from "@repo/db/drizzle-client";
import { dbSuite } from "@repo/db/test-database";
import assert from "node:assert/strict";
import { it } from "node:test";

import { createFolder, personalWorkspace } from "../test-support/workspace.fixture.ts";
import type { FilingAnswer, FilingAsk } from "./filing-ask.ts";
import { suggestFiling } from "./filing-suggest.ts";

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

const kitchen = async () => {
  const { accountId, workspace } = await personalWorkspace();
  const recipes = await createFolder(workspace, "Recipes");
  await createFolder(workspace, "Reading");

  return { accountId, workspace, recipes };
};

dbSuite("suggesting a folder for a save", () => {
  it("suggests where a page belongs before it is saved, from the same folders and rules", async () => {
    const { accountId, recipes } = await kitchen();

    const { asked, filer: answered } = filer({
      folder: "Recipes",
    });

    const suggestion = await suggestFiling(
      accountId,
      { kind: "url", text: "Whisk miso.", title: "Miso soup", url: "https://example.com/new" },
      answered,
    );

    assert.deepStrictEqual(suggestion, { parentId: recipes });
    assert.partialDeepStrictEqual(asked, [
      { folders: ["Reading", "Recipes"], text: "Whisk miso.", title: "Miso soup" },
    ]);
  });

  it("suggests nothing while the agent is off, or when the model can't answer", async () => {
    const { accountId } = await kitchen();

    const subject = { kind: "url", text: "", title: "Soup", url: null } satisfies Parameters<
      typeof suggestFiling
    >[1];

    assert.deepStrictEqual(await suggestFiling(accountId, subject, failing), {
      parentId: null,
    });

    await db.insert(agentPreference).values({ accountId, enabled: false });
    const { asked, filer: answered } = filer({ folder: "Recipes" });

    assert.deepStrictEqual(await suggestFiling(accountId, subject, answered), {
      parentId: null,
    });
    assert.deepStrictEqual(asked, []);
  });
});
