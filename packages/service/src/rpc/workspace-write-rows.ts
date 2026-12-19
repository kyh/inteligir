import { bodySyncedSchema } from "@repo/contract/workspace/workspace-wire";
import { organizedSchema } from "@repo/contract/rpc/workspace-contract";
import { TooManyRequestsError } from "@repo/contract/rpc/v1-errors";
import { z } from "zod";

import { editBody } from "../body/edit-body.ts";
import { syncBody } from "../body/sync-body.ts";
import { reserveBlob, settleBlob } from "../blobs/blob-write.ts";
import { spendHolderBudget } from "../rate-limit.ts";
import { answer, writing } from "../workspace/workspace-access.ts";
import { IMPORT_ACTOR, importLandedSchema, landImported } from "../workspace/workspace-imports.ts";
import {
  upload,
  createFolder,
  createFile,
  createNote,
  landedSummaries,
  organizeFiles,
  purgeFiles,
  refreshFile,
  setDeleted,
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
import { writeWorkspace } from "../workspace/workspace-store.ts";
import { sweepFiles, sweptAnswerSchema } from "../workspace/workspace-sweeps.ts";
import { undoTurns } from "../workspace/workspace-undo.ts";
import { landedSchema, landFields, landPropertyOps } from "../workspace/workspace-writes.ts";
import { removeAutomation, saveAutomation } from "../workspace/workspace-automations.ts";
import { removeProperty, saveProperty } from "../workspace/workspace-properties.ts";
import { removeView, saveView } from "../workspace/workspace-views.ts";

const ids = z.array(z.string());
const changedSchema = z.object({ addressHeld: ids, changed: ids, missing: ids });
const purgedSchema = z.object({ missing: ids, purged: ids });
const seqSchema = z.object({ seq: z.number() });
const savedViewAnswerSchema = seqSchema.extend({ id: z.string() });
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
    land: writing.imports.land.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          { ...context.workspace, actor: IMPORT_ACTOR },
          { answer: importLandedSchema, opId: input.opId },
          async (scope) => await landImported(scope, input.files),
        ),
      ),
    ),
  },
  files: {
    create: writing.files.create.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await createFile(scope, input) }),
        ),
      ),
    ),
    upload: writing.files.upload.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await upload(scope, input) }),
        ),
      ),
    ),
    createFolder: writing.files.createFolder.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await createFolder(scope, input) }),
        ),
      ),
    ),
    createNote: writing.files.createNote.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await createNote(scope, input) }),
        ),
      ),
    ),
    edit: writing.files.edit.handler(async ({ context, input }) =>
      answer(await editBody(context.workspace, input)),
    ),
    delete: writing.files.delete.handler(async ({ context, input }) => {
      const { changed, missing } = answer(
        await writeWorkspace(
          context.workspace,
          { answer: changedSchema, opId: input.opId },
          async (scope) => await setDeleted(scope, { deleted: true, ids: input.ids }),
        ),
      );

      return { deleted: changed, missing };
    }),
    organize: writing.files.organize.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: organizedSchema, opId: input.opId },
          async (scope) => ({
            files: landedSummaries(await organizeFiles(scope, input)),
          }),
        ),
      ),
    ),
    purge: writing.files.purge.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: purgedSchema, opId: input.opId },
          async (scope) => await purgeFiles(scope, input.ids),
        ),
      ),
    ),
    duplicate: writing.files.duplicate.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await duplicateFile(scope, input) }),
        ),
      ),
    ),
    publish: writing.files.publish.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: publishedAnswerSchema, opId: input.opId },
          async (scope) => await publishFile(scope, input.id),
        ),
      ),
    ),
    unpublish: writing.files.unpublish.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: publishedAnswerSchema, opId: input.opId },
          async (scope) => await unpublishFile(scope, input.id),
        ),
      ),
    ),
    restoreVersion: writing.files.restoreVersion.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await restoreVersion(scope, input.id, input.savedAt) }),
        ),
      ),
    ),
    refresh: writing.files.refresh.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: landedSchema, opId: input.opId },
          async (scope) => ({ file: await refreshFile(scope, input.id) }),
        ),
      ),
    ),
    restore: writing.files.restore.handler(async ({ context, input }) => {
      const { addressHeld, changed, missing } = answer(
        await writeWorkspace(
          context.workspace,
          { answer: changedSchema, opId: input.opId },
          async (scope) => await setDeleted(scope, { deleted: false, ids: input.ids }),
        ),
      );

      return { addressHeld, missing, restored: changed };
    }),
    save: writing.files.save.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedSchema, opId: input.opId },
          async (scope) => await savePage(scope, input),
        ),
      ),
    ),
    saveLink: writing.files.saveLink.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedSchema, opId: input.opId },
          async (scope) => await saveLink(scope, input),
        ),
      ),
    ),
    saveLinks: writing.files.saveLinks.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedLinksSchema, opId: input.opId },
          async (scope) => await saveLinks(scope, input.links),
        ),
      ),
    ),
    syncBody: writing.files.syncBody.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: bodySyncedSchema, opId: undefined },
          async (scope) =>
            await syncBody(scope, { fileId: input.id, update: input.update, vector: input.vector }),
        ),
      ),
    ),
    sweep: writing.files.sweep.handler(async ({ context, input: { opId, verb, ...swept } }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: sweptAnswerSchema, opId },
          async (scope) => await sweepFiles(scope, swept, verb),
        ),
      ),
    ),
  },
  write: writing.write.handler(async ({ context, input }) =>
    answer(
      await writeWorkspace(
        context.workspace,
        { answer: landedSchema, opId: input.opId },
        async (scope) => ({ file: await landPropertyOps(scope, input) }),
      ),
    ),
  ),
  properties: {
    remove: writing.properties.remove.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: seqSchema, opId: input.opId },
          async (scope) => await removeProperty(scope, input.name, landFields),
        ),
      ),
    ),
    save: writing.properties.save.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: seqSchema, opId: input.opId },
          async (scope) => await saveProperty(scope, input, landFields),
        ),
      ),
    ),
  },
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
  automations: {
    remove: writing.automations.remove.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: seqSchema, opId: input.opId },
          async (scope) => await removeAutomation(scope, input.id),
        ),
      ),
    ),
    save: writing.automations.save.handler(async ({ context, input }) =>
      answer(
        await writeWorkspace(
          context.workspace,
          { answer: savedViewAnswerSchema, opId: input.opId },
          async (scope) => await saveAutomation(scope, input.automation),
        ),
      ),
    ),
  },
};
