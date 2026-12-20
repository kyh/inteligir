import { urlKey } from "@repo/contract/files/file-url";
import type { ParentTarget } from "@repo/contract/workspace/cell-rules";
import { keepsArticleApart, pageFields, stubFields } from "@repo/contract/workspace/file-makes";
import { takesRead, withPage } from "@repo/contract/workspace/file-reading";
import type { ReadPage } from "@repo/contract/workspace/file-reading";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import { liveFileRowSchema } from "@repo/contract/workspace/workspace-wire";
import { z } from "zod";

import { heldArticleId, keepArticle, withArticle } from "./article-body.ts";
import { parentOfTarget } from "./workspace-parents.ts";
import { refuse } from "./workspace-refusal.ts";
import type { WorkspaceRefusal } from "./workspace-refusal.ts";
import { mintWorkspaceId } from "./workspace-ids.ts";
import { landNew, noteOf } from "./workspace-files.ts";
import { landFile } from "./workspace-landing.ts";
import type { LiveFileRow } from "./workspace-landing.ts";
import { liveFileAt, readBodyFacts, readFileWhole } from "./workspace-rows.ts";
import type { WriteScope } from "./workspace-store.ts";
import { liveRowOf } from "./workspace-writes.ts";

export const savedSchema = z.object({ created: z.boolean(), file: liveFileRowSchema });

interface SavedFile {
  readonly created: boolean;
  readonly file: LiveFileRow;
}

const heldFile = async (scope: WriteScope, url: string) => {
  const key = urlKey(url);

  return key === null ? null : await liveFileAt(scope.tx, scope.accountId, key);
};

interface SavePageInput extends ReadPage {
  readonly id: string;
  readonly url: string;
  readonly article: readonly WorkspaceBlock[];
  readonly parentId: string | null;
  readonly note?: string | undefined;
  readonly savedAt: number;
}

const bodyWithArticle = (
  blocks: readonly BodyBlock[],
  kind: WorkspaceFileFields["kind"],
  article: readonly WorkspaceBlock[],
) => (keepsArticleApart(kind) ? blocks : withArticle(blocks, article));

const holdsArticle = async (
  scope: WriteScope,
  held: { readonly id: string; readonly fields: WorkspaceFileFields },
) => {
  if (keepsArticleApart(held.fields.kind)) {
    return (await heldArticleId(scope.tx, scope.accountId, held.id)) !== null;
  }

  const facts = await readBodyFacts(scope.tx, scope.accountId, held.id);

  return facts === null ? null : facts.digest.article;
};

export const savePage = async (scope: WriteScope, input: SavePageInput) => {
  const held = await heldFile(scope, input.url);

  if (held === null) {
    const note = await noteOf(scope, input.note);
    const fields = pageFields(input, scope.now);

    const made = await landNew(scope, {
      blocks: bodyWithArticle(note, fields.kind, input.article),
      fields,
      id: input.id,
    });

    if (keepsArticleApart(fields.kind)) {
      await keepArticle(scope, input.id, input.article);
    }

    return { created: true, file: made } satisfies SavedFile;
  }

  const hasArticle = await holdsArticle(scope, held);

  const whole =
    hasArticle !== null && takesRead(held.fields.reading, hasArticle, input)
      ? await readFileWhole(scope.tx, scope.accountId, held.id)
      : null;

  if (whole === null) {
    return { created: false, file: liveRowOf(held) } satisfies SavedFile;
  }

  const { kind } = whole.file.fields;

  const landed = await landFile(scope, {
    before: whole.file,
    body: keepsArticleApart(kind) ? null : withArticle(whole.blocks, input.article),
    fields: withPage(whole.file.fields, input, scope.now),
    fileId: held.id,
  });

  if (keepsArticleApart(kind)) {
    await keepArticle(scope, held.id, input.article);
  }

  return { created: false, file: landed } satisfies SavedFile;
};

interface SaveLinkInput {
  readonly url: string;
  readonly id?: string | undefined;
  readonly note?: string | undefined;
  readonly parent?: ParentTarget | undefined;
  readonly savedAt?: number | undefined;
  readonly title?: string | undefined;
}

export const saveLink = async (scope: WriteScope, input: SaveLinkInput) => {
  const held = await heldFile(scope, input.url);

  if (held !== null) {
    return { created: false, file: liveRowOf(held) } satisfies SavedFile;
  }

  const id = input.id ?? mintWorkspaceId(scope.now);
  const parentId = await parentOfTarget(scope, input.parent, [{ id, kind: "url" }]);

  const stub = await landNew(scope, {
    blocks: await noteOf(scope, input.note),
    fields: stubFields({
      parentId: parentId ?? null,
      savedAt: input.savedAt ?? scope.now,
      title: input.title,
      url: input.url,
    }),
    id,
  });

  return { created: true, file: stub } satisfies SavedFile;
};

export const savedLinksSchema = z.object({
  refused: z.array(z.object({ reason: z.string(), url: z.string() })),
  saved: z.array(z.object({ created: z.boolean(), id: z.string(), url: z.string() })),
});

const REFUSED_WORDS: Partial<Record<WorkspaceRefusal["kind"], string>> = {
  conflict: "that parent can't hold a link",
  "not-found": "that parent is not in the workspace",
  "too-large": "too large to save",
};

export const saveLinks = async (scope: WriteScope, links: readonly SaveLinkInput[]) => {
  const saved: z.input<typeof savedLinksSchema>["saved"] = [];
  const refused: z.input<typeof savedLinksSchema>["refused"] = [];

  for (const link of links) {
    const landed = await scope.attempt(async (part) => await saveLink(part, link));

    if (landed.ok) {
      saved.push({ created: landed.value.created, id: landed.value.file.id, url: link.url });
    } else if (landed.refusal.kind === "quota") {
      refuse(landed.refusal);
    } else {
      refused.push({
        reason: REFUSED_WORDS[landed.refusal.kind] ?? "could not be saved",
        url: link.url,
      });
    }
  }

  return { refused, saved };
};
