import { answerCard } from "@repo/contract/workspace/file-listing";
import { NotFoundError } from "@repo/contract/rpc/v1-errors";
import { db } from "@repo/db/drizzle-client";

import { DIALECT_SPEC } from "../agent/agent-prompt.ts";
import { suggestFiling } from "../filing/filing-suggest.ts";
import { reading } from "../workspace/workspace-access.ts";
import { workspaceChanges } from "../workspace/workspace-changes.ts";
import { liveNoticesOf } from "../live/live-notices.ts";
import { namedFiles, settleNotes } from "../workspace/workspace-imports.ts";
import {
  listingChildren,
  listingPage,
  listingScopes,
  listingReminders,
  listingTitles,
  readWorkspace,
  relatedFiles,
  viewRows,
} from "../workspace/workspace-listing.ts";
import { readView } from "../workspace/view-read.ts";
import { savedViews } from "../workspace/workspace-views.ts";
import { aiReadingOn } from "../workspace/ai-reading.ts";
import { automationsOf } from "../workspace/workspace-automations.ts";
import { publicationOf } from "../publish/publication.ts";
import { propertyDefs } from "../workspace/workspace-properties.ts";
import {
  workspaceOutline,
  listFiles,
  readFileView,
  readVersionView,
  searchFiles,
} from "../workspace/workspace-reads.ts";
import { readFileRow, readFileWhole } from "../workspace/workspace-rows.ts";
import { liveAttachmentsOf } from "../workspace/workspace-attachments.ts";
import { listVersions } from "../workspace/workspace-versions.ts";
import type { StoredFile } from "../workspace/workspace-rows.ts";
import { undoableTurns } from "../workspace/workspace-undo.ts";

const fileRow = ({ card, fields, id, seq, updatedAt }: StoredFile) => ({
  card: answerCard(card),
  fields,
  id,
  seq,
  updatedAt,
});

export const workspaceReadRows = {
  agent: {
    undoable: reading.agent.undoable.handler(async ({ context, input }) => ({
      turns: await undoableTurns(db, context.workspace.accountId, input.threadId),
    })),
  },
  changes: reading.changes.handler(
    async ({ context, input }) =>
      await workspaceChanges(db, context.workspace.accountId, input.after),
  ),
  guide: reading.guide.handler(() => ({ markdown: DIALECT_SPEC })),
  live: reading.live.handler(({ context }) => liveNoticesOf(context.workspace.accountId)),
  imports: {
    named: reading.imports.named.handler(
      async ({ context, input }) => await namedFiles(db, context.workspace.accountId, input.shas),
    ),
    settle: reading.imports.settle.handler(async ({ context, input }) => ({
      notes: await readWorkspace(
        async (tx) => await settleNotes(tx, context.workspace.accountId, input.notes),
      ),
    })),
  },
  files: {
    attachments: reading.files.attachments.handler(async ({ context, input }) => ({
      files: await liveAttachmentsOf(db, context.workspace.accountId, input.id),
    })),
    versions: reading.files.versions.handler(async ({ context, input }) => ({
      versions: await listVersions(db, context.workspace.accountId, input.id),
    })),
    publication: reading.files.publication.handler(
      async ({ context, input }) =>
        await readWorkspace(
          async (tx) => await publicationOf(tx, context.workspace.accountId, input.id),
        ),
    ),
    version: reading.files.version.handler(async ({ context, input }) => {
      const version = await readWorkspace(
        async (tx) => await readVersionView(tx, context.workspace.accountId, input),
      );

      if (version === null) {
        throw new NotFoundError();
      }

      return version;
    }),
    get: reading.files.get.handler(async ({ context, input }) => {
      const whole = await readFileWhole(db, context.workspace.accountId, input.id);

      if (whole === null) {
        throw new NotFoundError();
      }

      return { ...fileRow(whole.file), blocks: [...whole.blocks], bodyVersion: whole.bodyVersion };
    }),
    related: reading.files.related.handler(
      async ({ context, input }) =>
        await readWorkspace(
          async (tx) => await relatedFiles(tx, context.workspace.accountId, input.id, input.limit),
        ),
    ),
    list: reading.files.list.handler(
      async ({ context, input }) =>
        await readWorkspace(async (tx) => await listFiles(tx, context.workspace.accountId, input)),
    ),
    read: reading.files.read.handler(async ({ context, input }) => {
      const view = await readWorkspace(
        async (tx) => await readFileView(tx, context.workspace.accountId, input),
      );

      if (view === null) {
        throw new NotFoundError();
      }

      return view;
    }),
    row: reading.files.row.handler(async ({ context, input }) => {
      const held = await readFileRow(db, context.workspace.accountId, input.id);

      if (held === null) {
        throw new NotFoundError();
      }

      return { ...fileRow(held.file), bodyVersion: held.bodyVersion };
    }),
  },
  listing: {
    children: reading.listing.children.handler(
      async ({ context, input }) =>
        await readWorkspace(
          async (tx) => await listingChildren(tx, context.workspace.accountId, input.parentId),
        ),
    ),
    page: reading.listing.page.handler(
      async ({ context, input }) =>
        await readWorkspace(
          async (tx) => await listingPage(tx, context.workspace.accountId, input),
        ),
    ),
    scopes: reading.listing.scopes.handler(
      async ({ context }) =>
        await readWorkspace(async (tx) => {
          const { accountId } = context.workspace;
          const { views } = await savedViews(tx, accountId);

          return { ...(await listingScopes(tx, accountId)), views };
        }),
    ),
    reminders: reading.listing.reminders.handler(
      async ({ context }) => await listingReminders(db, context.workspace.accountId),
    ),
    titles: reading.listing.titles.handler(
      async ({ context }) => await listingTitles(db, context.workspace.accountId),
    ),
  },
  organize: {
    outline: reading.organize.outline.handler(
      async ({ context }) =>
        await readWorkspace(async (tx) => await workspaceOutline(tx, context.workspace.accountId)),
    ),
    suggest: reading.organize.suggest.handler(
      async ({ context, input }) => await suggestFiling(context.workspace.accountId, input),
    ),
  },
  aiReading: {
    status: reading.aiReading.status.handler(async ({ context }) => ({
      enabled: await aiReadingOn(db, context.workspace.accountId),
    })),
  },
  automations: {
    list: reading.automations.list.handler(async ({ context }) => ({
      automations: await readWorkspace(
        async (tx) => await automationsOf(tx, context.workspace.accountId),
      ),
    })),
  },
  properties: {
    list: reading.properties.list.handler(async ({ context }) => ({
      properties: await readWorkspace(
        async (tx) => await propertyDefs(tx, context.workspace.accountId),
      ),
    })),
  },
  views: {
    read: reading.views.read.handler(async ({ context, input }) => {
      const view = await readWorkspace(
        async (tx) => await readView(tx, context.workspace.accountId, input),
      );

      if (view === null) {
        throw new NotFoundError();
      }

      return view;
    }),
    rows: reading.views.rows.handler(
      async ({ context, input }) =>
        await readWorkspace(
          async (tx) => await viewRows(tx, context.workspace.accountId, input.source),
        ),
    ),
  },
  search: reading.search.handler(
    async ({ context, input }) =>
      await readWorkspace(async (tx) => await searchFiles(tx, context.workspace.accountId, input)),
  ),
};
