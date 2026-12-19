import { bodyWriteSchema } from "@repo/contract/workspace/workspace-wire";
import { organizedSchema } from "@repo/contract/rpc/workspace-contract";
import { TooManyRequestsError } from "@repo/contract/rpc/v1-errors";
import { z } from "zod";

import { editBody } from "../body/edit-body.ts";
import { writeBody } from "../body/write-body.ts";
import { reserveFile, settleFile } from "../files/file-landing.ts";
import { spendHolderBudget } from "../rate-limit.ts";
import { answer, writing } from "../workspace/workspace-access.ts";
import { IMPORT_ACTOR, importLandedSchema, landImported } from "../workspace/workspace-imports.ts";
import {
  createFile,
  createFolder,
  createItem,
  createNote,
  landedSummaries,
  organizeItems,
  purgeItems,
  refreshItem,
  setDeleted,
  setList,
} from "../workspace/workspace-items.ts";
import {
  savedLinksSchema,
  savedSchema,
  saveLink,
  saveLinks,
  savePage,
} from "../workspace/workspace-saves.ts";
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { sweepItems, sweptAnswerSchema } from "../workspace/workspace-sweeps.ts";
import { undoTurns } from "../workspace/workspace-undo.ts";
import { landedSchema, landPropertyOps } from "../workspace/workspace-writes.ts";
import { removeView, saveView } from "../workspace/saved-views.ts";

const ids = z.array(z.string());
const changedSchema = z.object({ addressHeld: ids, changed: ids, missing: ids });
const purgedSchema = z.object({ missing: ids, purged: ids });
const seqSchema = z.object({ seq: z.number() });
const savedViewAnswerSchema = seqSchema.extend({ id: z.string() });

export const workspaceWriteRows = {
  agent: {
    undo: writing.agent.undo.handler(async ({ context, input }) =>
      answer(await undoTurns(context.workspace, input)),
    ),
  },
  files: {
    reserve: writing.files.reserve.handler(async ({ context, input }) => {
      const spent = await spendHolderBudget("fileReserve", context.workspace.accountId);

      if (spent.kind === "refused") {
        const { retryAfterSeconds } = spent;
        throw new TooManyRequestsError({ data: { retryAfterSeconds } });
      }

      return answer(await reserveFile(context.workspace, input));
    }),
    settle: writing.files.settle.handler(async ({ context, input }) =>
      answer(await settleFile(context.workspace, input)),
    ),
  },
  imports: {
    land: writing.imports.land.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          { ...context.workspace, actor: IMPORT_ACTOR },
          { answer: importLandedSchema, opId: input.opId },
          async (scope) => await landImported(scope, input.items),
        ),
      ),
    ),
  },
  items: {
    create: writing.items.create.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ item: await createItem(scope, input) }),
        ),
      ),
    ),
    setList: writing.items.setList.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ item: await setList(scope, input) }),
        ),
      ),
    ),
    createFile: writing.items.createFile.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ item: await createFile(scope, input) }),
        ),
      ),
    ),
    createFolder: writing.items.createFolder.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ item: await createFolder(scope, input) }),
        ),
      ),
    ),
    createNote: writing.items.createNote.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ item: await createNote(scope, input) }),
        ),
      ),
    ),
    edit: writing.items.edit.handler(async ({ context, input }) =>
      answer(await editBody(context.workspace, input)),
    ),
    delete: writing.items.delete.handler(async ({ context, input }) => {
      const { changed, missing } = answer(
        await writeWorkspace(
          context.workspace,
          { answer: changedSchema, opId: input.opId },
          async (scope) => await setDeleted(scope, { deleted: true, ids: input.ids }),
        ),
      );

      return { deleted: changed, missing };
    }),
    organize: writing.items.organize.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: organizedSchema, opId: input.opId },
          async (scope) => ({
            items: landedSummaries(await organizeItems(scope, input)),
          }),
        ),
      ),
    ),
    purge: writing.items.purge.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: purgedSchema, opId: input.opId },
          async (scope) => await purgeItems(scope, input.ids),
        ),
      ),
    ),
    refresh: writing.items.refresh.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ item: await refreshItem(scope, input.id) }),
        ),
      ),
    ),
    restore: writing.items.restore.handler(async ({ context, input }) => {
      const { addressHeld, changed, missing } = answer(
        await writeWorkspace(
          context.workspace,
          { answer: changedSchema, opId: input.opId },
          async (scope) => await setDeleted(scope, { deleted: false, ids: input.ids }),
        ),
      );

      return { addressHeld, missing, restored: changed };
    }),
    save: writing.items.save.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedSchema, opId: input.opId },
          async (scope) => await savePage(scope, input),
        ),
      ),
    ),
    saveLink: writing.items.saveLink.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedSchema, opId: input.opId },
          async (scope) => await saveLink(scope, input),
        ),
      ),
    ),
    saveLinks: writing.items.saveLinks.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedLinksSchema, opId: input.opId },
          async (scope) => await saveLinks(scope, input.links),
        ),
      ),
    ),
    saveBody: writing.items.saveBody.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: bodyWriteSchema, opId: undefined },
          async (scope) =>
            await writeBody(scope, {
              baseVersion: input.baseVersion,
              blocks: input.blocks,
              itemId: input.id,
            }),
        ),
      ),
    ),
    sweep: writing.items.sweep.handler(async ({ context, input: { opId, verb, ...swept } }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: sweptAnswerSchema, opId },
          async (scope) => await sweepItems(scope, swept, verb),
        ),
      ),
    ),
  },
  write: writing.write.handler(async ({ context, input }) =>
    answer(
      await writeWorkspace(
        context.workspace,
        { answer: landedSchema, opId: input.opId },
        async (scope) => ({ item: await landPropertyOps(scope, input) }),
      ),
    ),
  ),
  views: {
    remove: writing.views.remove.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: seqSchema, opId: input.opId },
          async (scope) => await removeView(scope, input.id),
        ),
      ),
    ),
    save: writing.views.save.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedViewAnswerSchema, opId: input.opId },
          async (scope) => await saveView(scope, input.view),
        ),
      ),
    ),
  },
};
