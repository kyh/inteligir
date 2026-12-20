import { randomUUID } from "node:crypto";

import { blobKindOfMime } from "@repo/contract/files/file-kind";
import type { BlobKind } from "@repo/contract/files/file-kind";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { blob, file, fileLink } from "@repo/db/workspace-schema";
import { editFileView } from "@repo/editor/headless/body/file-edit";
import type { EditOutcome, ViewEdit } from "@repo/editor/headless/body/file-edit";
import { workspaceLinks } from "@repo/editor/headless/codec/workspace-links";
import { readInOneRound } from "@repo/editor/headless/codec/one-round-lookup";
import type { LookupAnswers, LookupAsks } from "@repo/editor/headless/codec/one-round-lookup";
import { readBody } from "@repo/editor/headless/codec/read-body";
import type { BodyRefusal } from "@repo/editor/headless/codec/read-body";
import { and, arrayOverlaps, eq, inArray, isNull, or } from "drizzle-orm";

import { errorFields } from "../log.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WriteScope } from "./workspace-store.ts";

const titledOf = async (db: DbExecutor, accountId: string, keys: readonly string[]) => {
  const rows =
    keys.length === 0
      ? []
      : await db
          .select({
            aliasKeys: file.aliasKeys,
            card: file.card,
            id: file.id,
            titleKey: file.titleKey,
          })
          .from(file)
          .where(
            and(
              eq(file.accountId, accountId),
              isNull(file.deletedAt),
              or(inArray(file.titleKey, [...keys]), arrayOverlaps(file.aliasKeys, [...keys])),
            ),
          );

  return new Map(
    keys.map((key) => {
      const [only, ...others] = rows.filter(
        (row) => row.titleKey === key || row.aliasKeys.includes(key),
      );

      return [
        key,
        only === undefined || others.length > 0
          ? null
          : { fileId: only.id, title: only.card.title },
      ];
    }),
  ) satisfies LookupAnswers["titled"];
};

const titlesOf = async (db: DbExecutor, accountId: string, ids: readonly string[]) => {
  const rows =
    ids.length === 0
      ? []
      : await db
          .select({ card: file.card, id: file.id })
          .from(file)
          .where(and(eq(file.accountId, accountId), inArray(file.id, [...ids])));

  const held = new Map(rows.map((row) => [row.id, row.card.title]));

  return new Map(ids.map((id) => [id, held.get(id) ?? null])) satisfies LookupAnswers["titles"];
};

const linkedTitlesOf = async (db: DbExecutor, accountId: string, sourceId: string) => {
  const rows = await db
    .select({ card: file.card, id: file.id })
    .from(fileLink)
    .innerJoin(file, and(eq(file.accountId, fileLink.accountId), eq(file.id, fileLink.targetId)))
    .where(and(eq(fileLink.accountId, accountId), eq(fileLink.sourceId, sourceId)));

  return new Map(rows.map((row) => [row.id, row.card.title])) satisfies LookupAnswers["titles"];
};

const fileKindsOf = async (db: DbExecutor, accountId: string, shas: readonly string[]) => {
  const rows =
    shas.length === 0
      ? []
      : await db
          .select({ mime: blob.mime, sha256: blob.sha256 })
          .from(blob)
          .where(and(eq(blob.accountId, accountId), inArray(blob.sha256, [...shas])));

  const held = new Map<string, BlobKind>(rows.map((row) => [row.sha256, blobKindOfMime(row.mime)]));

  return new Map<string, BlobKind | null>(
    shas.map((sha) => [sha, held.get(sha) ?? null]),
  ) satisfies LookupAnswers["fileKinds"];
};

const answerOf = (db: DbExecutor, accountId: string) => async (asks: LookupAsks) => {
  const [titled, titles, fileKinds] = await Promise.all([
    titledOf(db, accountId, [...asks.titleKeys]),
    titlesOf(db, accountId, [...asks.fileIds]),
    fileKindsOf(db, accountId, [...asks.shas]),
  ]);

  return { fileKinds, titled, titles } satisfies LookupAnswers;
};

const logUnanswered = (asks: LookupAsks) => {
  const count = asks.titleKeys.size + asks.fileIds.size + asks.shas.size;

  if (count > 0) {
    console.error({ count, event: "codec-asked-past-its-round" });
  }
};

const faultOf = (reason: BodyRefusal) => {
  switch (reason.kind) {
    case "too-deep":
    case "unstorable": {
      return reason.kind;
    }

    case "failed": {
      console.error({ event: "markdown-read-failed", ...errorFields(reason.error) });

      return "unstorable" as const;
    }

    default: {
      throw new Error(`unexpected ${String(reason satisfies never)}`);
    }
  }
};

export const noteBlocksOf: (
  scope: Pick<WriteScope, "accountId" | "tx">,
  markdown: string,
) => Promise<readonly BodyBlock[]> = async (
  scope: Pick<WriteScope, "accountId" | "tx">,
  markdown: string,
) => {
  const { unanswered, value: read } = await readInOneRound(
    (lookup) => {
      const links = workspaceLinks(lookup);

      return readBody(markdown, { links, newBlockId: randomUUID, wiki: links.wiki });
    },
    answerOf(scope.tx, scope.accountId),
  );

  logUnanswered(unanswered);

  if (!read.ok) {
    return refuse({ fault: faultOf(read.reason), kind: "markdown-refused" });
  }

  return read.blocks.map((block) => ({ block, section: "note" }));
};

export const editOutcomeOf = async (
  db: DbExecutor,
  accountId: string,
  edit: {
    readonly fileId: string;
    readonly blocks: readonly BodyBlock[];
    readonly edits: readonly ViewEdit[];
  },
) => {
  const known: LookupAnswers = {
    fileKinds: new Map(),
    titled: new Map(),
    titles: await linkedTitlesOf(db, accountId, edit.fileId),
  };

  const { unanswered, value } = await readInOneRound<EditOutcome>(
    (lookup) => editFileView(edit.blocks, edit.edits, { ...lookup, newBlockId: randomUUID }),
    answerOf(db, accountId),
    known,
  );

  logUnanswered(unanswered);

  if (value.kind === "failed") {
    console.error({ event: "markdown-read-failed", ...errorFields(value.error) });
  }

  return value;
};
