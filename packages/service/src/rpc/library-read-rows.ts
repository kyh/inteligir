import { answerCard } from "@repo/contract/library/library-index";
import { NotFoundError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";

import { DIALECT_SPEC } from "../agent/agent-prompt.ts";
import { suggestFiling } from "../filing/auto-file-run.ts";
import { reading } from "../library/library-access.ts";
import { libraryChanges } from "../library/library-changes.ts";
import { libraryHeads } from "../library/library-heads.ts";
import { namedFiles, settleNotes } from "../library/library-imports.ts";
import {
  listingChildren,
  listingPage,
  listingScopes,
  listingTitles,
  readLibrary,
  relatedItems,
} from "../library/library-listing.ts";
import { savedViews } from "../library/saved-views.ts";
import { libraryOutline, listItems, readItemView, searchItems } from "../library/library-reads.ts";
import { readItemRow, readItemWhole } from "../library/library-rows.ts";
import type { StoredItem } from "../library/library-rows.ts";
import { undoableTurns } from "../library/library-undo.ts";

const itemRow = ({ card, fields, id, seq, updatedAt }: StoredItem) => ({
  card: answerCard(card),
  fields,
  id,
  seq,
  updatedAt,
});

export const libraryReadRows = {
  agent: {
    undoable: reading.agent.undoable.handler(async ({ context, input }) => ({
      turns: await undoableTurns(db, context.library.accountId, input.threadId),
    })),
  },
  changes: reading.changes.handler(
    async ({ context, input }) => await libraryChanges(db, context.library.accountId, input.after),
  ),
  guide: reading.guide.handler(() => ({ markdown: DIALECT_SPEC })),
  heads: reading.heads.handler(({ context, signal }) =>
    libraryHeads(db, context.library.accountId, signal ?? new AbortController().signal),
  ),
  imports: {
    named: reading.imports.named.handler(
      async ({ context, input }) => await namedFiles(db, context.library.accountId, input.shas),
    ),
    settle: reading.imports.settle.handler(async ({ context, input }) => ({
      notes: await readLibrary(
        async (tx) => await settleNotes(tx, context.library.accountId, input.notes),
      ),
    })),
  },
  items: {
    get: reading.items.get.handler(async ({ context, input }) => {
      const whole = await readItemWhole(db, context.library.accountId, input.id);

      if (whole === null) {
        throw new NotFoundError();
      }

      return { ...itemRow(whole.item), blocks: [...whole.blocks], bodyVersion: whole.bodyVersion };
    }),
    related: reading.items.related.handler(
      async ({ context, input }) =>
        await readLibrary(
          async (tx) => await relatedItems(tx, context.library.accountId, input.id, input.limit),
        ),
    ),
    list: reading.items.list.handler(
      async ({ context, input }) =>
        await readLibrary(async (tx) => await listItems(tx, context.library.accountId, input)),
    ),
    read: reading.items.read.handler(async ({ context, input }) => {
      const view = await readLibrary(
        async (tx) => await readItemView(tx, context.library.accountId, input),
      );

      if (view === null) {
        throw new NotFoundError();
      }

      return view;
    }),
    row: reading.items.row.handler(async ({ context, input }) => {
      const held = await readItemRow(db, context.library.accountId, input.id);

      if (held === null) {
        throw new NotFoundError();
      }

      return { ...itemRow(held.item), bodyVersion: held.bodyVersion };
    }),
  },
  listing: {
    children: reading.listing.children.handler(
      async ({ context, input }) =>
        await readLibrary(
          async (tx) => await listingChildren(tx, context.library.accountId, input.parentId),
        ),
    ),
    page: reading.listing.page.handler(
      async ({ context, input }) =>
        await readLibrary(async (tx) => await listingPage(tx, context.library.accountId, input)),
    ),
    scopes: reading.listing.scopes.handler(
      async ({ context }) =>
        await readLibrary(async (tx) => {
          const { accountId } = context.library;
          const { views } = await savedViews(tx, accountId);

          return { ...(await listingScopes(tx, accountId)), views };
        }),
    ),
    titles: reading.listing.titles.handler(
      async ({ context }) => await listingTitles(db, context.library.accountId),
    ),
  },
  organize: {
    outline: reading.organize.outline.handler(
      async ({ context }) =>
        await readLibrary(async (tx) => await libraryOutline(tx, context.library.accountId)),
    ),
    suggest: reading.organize.suggest.handler(
      async ({ context, input }) => await suggestFiling(context.library.accountId, input),
    ),
  },
  search: reading.search.handler(
    async ({ context, input }) =>
      await readLibrary(async (tx) => await searchItems(tx, context.library.accountId, input)),
  ),
};
