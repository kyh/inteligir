import { urlKey } from "@repo/contract/items/item-url";
import type { ParentTarget } from "@repo/contract/library/cell-rules";
import { pageFields, savedNew, stubFields } from "@repo/contract/library/item-makes";
import { takesRead, withPage } from "@repo/contract/library/item-reading";
import type { ReadPage } from "@repo/contract/library/item-reading";
import type { LibraryBlock } from "@repo/contract/library/library-nodes";
import { liveItemRowSchema } from "@repo/contract/library/library-wire";
import { z } from "zod";

import { withArticle } from "./article-body.ts";
import { askAutoFile } from "./auto-file-job.ts";
import { askFills } from "./library-fills.ts";
import { parentOfTarget } from "./library-parents.ts";
import { refuse } from "./library-refusal.ts";
import type { LibraryRefusal } from "./library-refusal.ts";
import { mintLibraryId } from "./library-ids.ts";
import { landNew, noteOf } from "./library-items.ts";
import { landItem } from "./library-landing.ts";
import type { LiveItemRow } from "./library-landing.ts";
import { liveItemAt, readBodyFacts, readItemWhole } from "./library-rows.ts";
import type { WriteScope } from "./library-store.ts";
import { liveRowOf } from "./library-writes.ts";

export const savedSchema = z.object({ created: z.boolean(), item: liveItemRowSchema });

interface SavedItem {
  readonly created: boolean;
  readonly item: LiveItemRow;
}

const heldItem = async (scope: WriteScope, url: string) => {
  const key = urlKey(url);

  return key === null ? null : await liveItemAt(scope.tx, scope.accountId, key);
};

interface SavePageInput extends ReadPage {
  readonly id: string;
  readonly url: string;
  readonly article: readonly LibraryBlock[];
  readonly parentId: string | null;
  readonly note?: string | undefined;
  readonly savedAt: number;
  readonly tags: readonly string[];
}

export const savePage = async (scope: WriteScope, input: SavePageInput) => {
  const held = await heldItem(scope, input.url);

  if (held === null) {
    const note = await noteOf(scope, input.note);

    const made = await landNew(scope, {
      blocks: withArticle(note, input.article),
      fields: savedNew(pageFields(input, scope.now)),
      id: input.id,
    });

    await askAutoFile(scope, made.id);

    return { created: true, item: made } satisfies SavedItem;
  }

  const facts = await readBodyFacts(scope.tx, scope.accountId, held.id);

  const whole =
    facts !== null && takesRead(held.fields.reading, facts.digest.article, input)
      ? await readItemWhole(scope.tx, scope.accountId, held.id)
      : null;

  if (whole === null) {
    return { created: false, item: liveRowOf(held) } satisfies SavedItem;
  }

  return {
    created: false,
    item: await landItem(scope, {
      before: whole.item,
      body: withArticle(whole.blocks, input.article),
      fields: withPage(whole.item.fields, input, scope.now),
      itemId: held.id,
    }),
  } satisfies SavedItem;
};

interface SaveLinkInput {
  readonly url: string;
  readonly id?: string | undefined;
  readonly note?: string | undefined;
  readonly parent?: ParentTarget | undefined;
  readonly savedAt?: number | undefined;
  readonly tags?: readonly string[] | undefined;
  readonly title?: string | undefined;
}

export const saveLink = async (scope: WriteScope, input: SaveLinkInput) => {
  const held = await heldItem(scope, input.url);

  if (held !== null) {
    return { created: false, item: liveRowOf(held) } satisfies SavedItem;
  }

  const id = input.id ?? mintLibraryId(scope.now);
  const parentId = await parentOfTarget(scope, input.parent, [{ id, kind: "link" }]);

  const stub = await landNew(scope, {
    blocks: await noteOf(scope, input.note),
    fields: savedNew(
      stubFields({
        parentId: parentId ?? null,
        savedAt: input.savedAt ?? scope.now,
        tags: input.tags ?? [],
        title: input.title,
        url: input.url,
      }),
    ),
    id,
  });

  await askFills(scope, [stub]);
  await askAutoFile(scope, stub.id);

  return { created: true, item: stub } satisfies SavedItem;
};

export const savedLinksSchema = z.object({
  refused: z.array(z.object({ reason: z.string(), url: z.string() })),
  saved: z.array(z.object({ created: z.boolean(), id: z.string(), url: z.string() })),
});

const REFUSED_WORDS: Partial<Record<LibraryRefusal["kind"], string>> = {
  conflict: "that parent can't hold a link",
  "not-found": "that parent is not in the library",
  "too-large": "too large to save",
};

export const saveLinks = async (scope: WriteScope, links: readonly SaveLinkInput[]) => {
  const saved: z.input<typeof savedLinksSchema>["saved"] = [];
  const refused: z.input<typeof savedLinksSchema>["refused"] = [];

  for (const link of links) {
    const landed = await scope.attempt(async (part) => await saveLink(part, link));

    if (landed.ok) {
      saved.push({ created: landed.value.created, id: landed.value.item.id, url: link.url });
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
