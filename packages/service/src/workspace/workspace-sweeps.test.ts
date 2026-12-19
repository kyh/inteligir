import { randomUUID } from "node:crypto";

import { noteFields, stubFields } from "@repo/contract/workspace/file-makes";
import { paragraph } from "@repo/contract/test-support/workspace-files.test-utils";
import { db } from "@repo/db/drizzle-client";
import { file, workspaceState, purgedFile } from "@repo/db/workspace-schema";
import { dbSuite } from "@repo/db/test-database";
import { and, count, eq, isNotNull, isNull } from "drizzle-orm";
import assert from "node:assert/strict";
import { it } from "node:test";
import { z } from "zod";

import { personalWorkspace } from "../test-support/workspace.fixture.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { landNewFiles } from "./workspace-landing.ts";
import type { NewFile } from "./workspace-landing.ts";
import { writeWorkspace } from "./workspace-store.ts";

const PERSON = { kind: "person" } as const;
const SAVED_AT = 1_700_000_000_000;

const noteOf = (text: string) => {
  const id = mintWorkspaceId(Date.now());

  return {
    blocks: [{ block: paragraph(`${id}-p`, text), section: "note" }],
    fields: noteFields({ parentId: null, savedAt: SAVED_AT, title: "" }),
    id,
  } satisfies NewFile;
};

const seed = async (accountId: string, made: readonly NewFile[]) => {
  const landed = await writeWorkspace(
    { accountId, actor: PERSON },
    { answer: z.number(), opId: undefined },
    async (scope) => {
      const outcomes = await landNewFiles(scope, made);

      return outcomes.filter((outcome) => outcome.ok).length;
    },
  );

  assert.deepStrictEqual(landed, { ok: true, value: made.length });
};

const notesOf = (n: number) => Array.from({ length: n }, (_, at) => noteOf(`Loose ${String(at)}.`));

const counted = async (accountId: string, side: "live" | "deleted") => {
  const [row] = await db
    .select({ n: count() })
    .from(file)
    .where(
      and(
        eq(file.accountId, accountId),
        side === "live" ? isNull(file.deletedAt) : isNotNull(file.deletedAt),
      ),
    );

  return row?.n ?? 0;
};

const headOf = async (accountId: string) => {
  const [row] = await db
    .select({ head: workspaceState.head })
    .from(workspaceState)
    .where(eq(workspaceState.accountId, accountId));

  return row?.head ?? 0;
};

dbSuite("a sweep over a scope", () => {
  it(
    "lands 5,000 files of each verb in one call, naming the ones a rule left as they were",
    { timeout: 60_000 },
    async () => {
      const { accountId, workspace } = await personalWorkspace();
      const url = "https://pages.example/held";

      const link: NewFile = {
        blocks: [],
        fields: stubFields({ parentId: null, savedAt: SAVED_AT, url }),
        id: mintWorkspaceId(Date.now()),
      };

      await seed(accountId, [link, ...notesOf(4999)]);
      const all = { except: [], scope: { kind: "all" as const } };
      const deleted = { except: [], scope: { kind: "deleted" as const } };

      const before = await headOf(accountId);
      assert.deepStrictEqual(await workspace.files.sweep({ ...all, verb: { kind: "delete" } }), {
        files: 5000,
        refused: [],
      });
      assert.strictEqual(await counted(accountId, "deleted"), 5000);
      assert.strictEqual(await headOf(accountId), before + 1);

      const { file: holder } = await workspace.files.saveLink({ url });
      assert.deepStrictEqual(
        await workspace.files.sweep({ ...deleted, verb: { kind: "restore" } }),
        {
          files: 5000,
          refused: [link.id],
        },
      );
      assert.strictEqual(await counted(accountId, "live"), 5000);

      assert.deepStrictEqual(
        await workspace.files.sweep({
          ...all,
          verb: { kind: "organize", parent: { path: "Archive" }, pinned: true },
        }),
        { files: 5000, refused: [] },
      );
      const { fields: held } = await workspace.files.row({ id: holder.id });
      assert.notStrictEqual(held.parentId, null);
      assert.ok(Number.isFinite(held.pinnedAt));

      await workspace.files.sweep({ ...all, verb: { kind: "delete" } });
      assert.deepStrictEqual(await workspace.files.sweep({ ...deleted, verb: { kind: "purge" } }), {
        files: 5001,
        refused: [],
      });
      assert.strictEqual(await counted(accountId, "deleted"), 0);

      const [purged] = await db
        .select({ n: count() })
        .from(purgedFile)
        .where(eq(purgedFile.accountId, accountId));

      assert.strictEqual(purged?.n, 5001);
    },
  );

  it("pins over 1,000 files in the call", { timeout: 60_000 }, async () => {
    const { accountId, workspace } = await personalWorkspace();
    await seed(accountId, notesOf(1001));
    assert.deepStrictEqual(
      await workspace.files.sweep({
        except: [],
        scope: { kind: "all" },
        verb: { kind: "organize", pinned: true },
      }),
      { files: 1001, refused: [] },
    );

    const [pinned] = await db
      .select({ n: count() })
      .from(file)
      .where(and(eq(file.accountId, accountId), isNotNull(file.pinnedAt)));

    assert.strictEqual(pinned?.n, 1001);
  });

  it("organizes only the kinds it is narrowed to, and none of the files left out", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const kept = noteOf("Left out.");
    const swept = noteOf("Swept.");

    const link: NewFile = {
      blocks: [],
      fields: stubFields({
        parentId: null,
        savedAt: SAVED_AT,
        url: `https://pages.example/${randomUUID()}`,
      }),
      id: mintWorkspaceId(Date.now()),
    };

    await seed(accountId, [kept, swept, link]);
    assert.deepStrictEqual(
      await workspace.files.sweep({
        except: [kept.id],
        kinds: ["note"],
        scope: { kind: "all" },
        verb: { kind: "organize", pinned: true },
      }),
      { files: 1, refused: [] },
    );
    const sweptRow = await workspace.files.row({ id: swept.id });
    const keptRow = await workspace.files.row({ id: kept.id });
    const linkRow = await workspace.files.row({ id: link.id });

    assert.notStrictEqual(sweptRow.fields.pinnedAt, null);
    assert.strictEqual(keptRow.fields.pinnedAt, null);
    assert.strictEqual(linkRow.fields.pinnedAt, null);
  });

  it("files a scope under a note, leaving the note and the notes above it where they stand", async () => {
    const { accountId, workspace } = await personalWorkspace();
    const top = noteOf("Top.");
    const under = { ...noteOf("Under."), fields: { ...noteOf("").fields, parentId: top.id } };
    const loose = noteOf("Loose.");
    await seed(accountId, [top, loose]);
    await seed(accountId, [under]);

    assert.deepStrictEqual(
      await workspace.files.sweep({
        except: [],
        scope: { kind: "all" },
        verb: { kind: "organize", parent: { id: under.id } },
      }),
      { files: 3, refused: [] },
    );
    assert.partialDeepStrictEqual(await workspace.files.row({ id: loose.id }), {
      fields: { parentId: under.id },
    });
    assert.partialDeepStrictEqual(await workspace.files.row({ id: top.id }), {
      fields: { parentId: null },
    });
    assert.partialDeepStrictEqual(await workspace.files.row({ id: under.id }), {
      fields: { parentId: top.id },
    });
  });
});
