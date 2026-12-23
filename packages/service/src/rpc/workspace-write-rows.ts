import { bodySyncedSchema } from "@repo/contract/workspace/workspace-wire";
import { organizedSchema } from "@repo/contract/rpc/workspace-contract";
import { TooManyRequestsError } from "@repo/contract/rpc/v1-errors";
import { z } from "zod";

import { editBody } from "../body/edit-body.ts";
import { syncBody } from "../body/sync-body.ts";
import { reserveBlob, settleBlob } from "../blobs/blob-write.ts";
import { spendHolderBudget } from "../rate-limit.ts";
import { answer, answerWrite, writing } from "../workspace/workspace-access.ts";
import {
  IMPORT_ACTOR,
  importWrittenSchema,
  writeImported,
} from "../workspace/workspace-imports.ts";
import {
  upload,
  createFolder,
  createFile,
  createNote,
  deleteWithContents,
  writtenSummaries,
  organizeFiles,
  purgeWithContents,
  refreshFile,
  restoreWithContents,
} from "../workspace/workspace-files.ts";
import { duplicateFile } from "../workspace/workspace-duplicate.ts";
import { restoreVersion } from "../workspace/workspace-versions.ts";
import { publishFile, unpublishFile } from "../publish/publication.ts";
import {
  savedLinksSchema,
  savedSchema,
  saveLink,
  saveLinks,
  savePage,
} from "../workspace/workspace-saves.ts";
import { sweepFiles, sweptAnswerSchema } from "../workspace/workspace-sweeps.ts";
import { undoTurns } from "../workspace/workspace-undo.ts";
import { rewriteFields, writtenSchema, writePropertyOps } from "../workspace/workspace-writes.ts";
import { aiReadingSchema, setAiReading } from "../workspace/ai-reading.ts";
import { removeAutomation, saveAutomation } from "../workspace/workspace-automations.ts";
import { removeProperty, saveProperty } from "../workspace/workspace-properties.ts";
import { removeView, saveView } from "../workspace/workspace-views.ts";

const ids = z.array(z.string());
const deletedSchema = z.object({ deleted: ids, missing: ids });
const restoredSchema = z.object({ addressHeld: ids, missing: ids, restored: ids });
const purgedSchema = z.object({ missing: ids, purged: ids });
const seqSchema = z.object({ seq: z.number() });
const idAndSeqSchema = seqSchema.extend({ id: z.string() });
const publishedAnswerSchema = z.object({ slug: z.string().nullable() });

export const workspaceWriteRows = {
  agent: {
    undo: writing.agent.undo.handler(async ({ context, input }) =>
      answer(await undoTurns(context.workspace, input)),
    ),
  },
  blobs: {
    reserve: writing.blobs.reserve.handler(async ({ context, input }) => {
      const spent = await spendHolderBudget("fileReserve", context.workspace.accountId);

      if (spent.kind === "refused") {
        const { retryAfterSeconds } = spent;
        throw new TooManyRequestsError({ data: { retryAfterSeconds } });
      }

      return answer(await reserveBlob(context.workspace, input));
    }),
    settle: writing.blobs.settle.handler(async ({ context, input }) =>
      answer(await settleBlob(context.workspace, input)),
    ),
  },
  imports: {
    write: writing.imports.write.handler(
      async ({ context, input }) =>
        await answerWrite(
          { ...context.workspace, actor: IMPORT_ACTOR },
          importWrittenSchema,
          input.opId,
          async (scope) => await writeImported(scope, input.files),
        ),
    ),
  },
  files: {
    create: writing.files.create.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await createFile(scope, input),
        })),
    ),
    upload: writing.files.upload.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await upload(scope, input),
        })),
    ),
    createFolder: writing.files.createFolder.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await createFolder(scope, input),
        })),
    ),
    createNote: writing.files.createNote.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await createNote(scope, input),
        })),
    ),
    edit: writing.files.edit.handler(async ({ context, input }) =>
      answer(await editBody(context.workspace, input)),
    ),
    delete: writing.files.delete.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          deletedSchema,
          input.opId,
          async (scope) => await deleteWithContents(scope, input.ids),
        ),
    ),
    organize: writing.files.organize.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, organizedSchema, input.opId, async (scope) => ({
          files: writtenSummaries(await organizeFiles(scope, input)),
        })),
    ),
    purge: writing.files.purge.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          purgedSchema,
          input.opId,
          async (scope) => await purgeWithContents(scope, input),
        ),
    ),
    duplicate: writing.files.duplicate.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await duplicateFile(scope, input),
        })),
    ),
    publish: writing.files.publish.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          publishedAnswerSchema,
          input.opId,
          async (scope) => await publishFile(scope, input.id),
        ),
    ),
    unpublish: writing.files.unpublish.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          publishedAnswerSchema,
          input.opId,
          async (scope) => await unpublishFile(scope, input.id),
        ),
    ),
    restoreVersion: writing.files.restoreVersion.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await restoreVersion(scope, input.id, input.savedAt),
        })),
    ),
    refresh: writing.files.refresh.handler(
      async ({ context, input }) =>
        await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
          file: await refreshFile(scope, input.id),
        })),
    ),
    restore: writing.files.restore.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          restoredSchema,
          input.opId,
          async (scope) => await restoreWithContents(scope, input),
        ),
    ),
    save: writing.files.save.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          savedSchema,
          input.opId,
          async (scope) => await savePage(scope, input),
        ),
    ),
    saveLink: writing.files.saveLink.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          savedSchema,
          input.opId,
          async (scope) => await saveLink(scope, input),
        ),
    ),
    saveLinks: writing.files.saveLinks.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          savedLinksSchema,
          input.opId,
          async (scope) => await saveLinks(scope, input.links),
        ),
    ),
    syncBody: writing.files.syncBody.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          bodySyncedSchema,
          undefined,
          async (scope) =>
            await syncBody(scope, { fileId: input.id, update: input.update, vector: input.vector }),
        ),
    ),
    sweep: writing.files.sweep.handler(
      async ({ context, input: { opId, verb, ...swept } }) =>
        await answerWrite(
          context.workspace,
          sweptAnswerSchema,
          opId,
          async (scope) => await sweepFiles(scope, swept, verb),
        ),
    ),
  },
  write: writing.write.handler(
    async ({ context, input }) =>
      await answerWrite(context.workspace, writtenSchema, input.opId, async (scope) => ({
        file: await writePropertyOps(scope, input),
      })),
  ),
  properties: {
    remove: writing.properties.remove.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          seqSchema,
          input.opId,
          async (scope) => await removeProperty(scope, input.name, rewriteFields),
        ),
    ),
    save: writing.properties.save.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          seqSchema,
          input.opId,
          async (scope) => await saveProperty(scope, input, rewriteFields),
        ),
    ),
  },
  views: {
    remove: writing.views.remove.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          seqSchema,
          input.opId,
          async (scope) => await removeView(scope, input.id),
        ),
    ),
    save: writing.views.save.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          idAndSeqSchema,
          input.opId,
          async (scope) => await saveView(scope, input.view),
        ),
    ),
  },
  aiReading: {
    setEnabled: writing.aiReading.setEnabled.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          aiReadingSchema,
          input.opId,
          async (scope) => await setAiReading(scope, input.enabled),
        ),
    ),
  },
  automations: {
    remove: writing.automations.remove.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          seqSchema,
          input.opId,
          async (scope) => await removeAutomation(scope, input.id),
        ),
    ),
    save: writing.automations.save.handler(
      async ({ context, input }) =>
        await answerWrite(
          context.workspace,
          idAndSeqSchema,
          input.opId,
          async (scope) => await saveAutomation(scope, input.automation),
        ),
    ),
  },
};
