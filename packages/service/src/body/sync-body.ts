import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import { sameBody } from "@repo/contract/workspace/derive-file";
import { BODY_MAX_BYTES, bodyBytes } from "@repo/contract/workspace/workspace-wire";
import type { BodySynced } from "@repo/contract/workspace/workspace-wire";
import { fileBody } from "@repo/db/workspace-schema";
import { BODY_DOCS } from "@repo/editor/headless/body/body-doc";
import { and, eq } from "drizzle-orm";

import { landFile } from "../workspace/workspace-landing.ts";
import { refuse } from "../workspace/workspace-refusal.ts";
import { readFileWhole } from "../workspace/workspace-rows.ts";
import type { WriteScope } from "../workspace/workspace-store.ts";

export interface BodySync {
  readonly fileId: string;
  readonly update: string;
  readonly vector: string;
}

type SyncKind = Exclude<BodySynced["kind"], "deleted">;

const bodyIs = (scope: WriteScope, fileId: string) =>
  and(eq(fileBody.accountId, scope.accountId), eq(fileBody.fileId, fileId));

/**
 * Merges a device's update into the note's document and lands what it reads as, so the card,
 * search and links follow typing like any other write. An update that would leave a body the store
 * refuses is not merged: the device keeps it and sends it with its next change.
 */
export const syncBody = async (scope: WriteScope, sync: BodySync) => {
  const { fileId } = sync;
  const whole = await readFileWhole(scope.tx, scope.accountId, fileId);

  if (whole === null) {
    return refuse({ kind: "not-found" });
  }

  if (whole.file.fields.deletedAt !== null) {
    return { kind: "deleted" } satisfies BodySynced;
  }

  const [row] = await scope.tx
    .select({ doc: fileBody.doc })
    .from(fileBody)
    .where(bodyIs(scope, fileId));

  const prior = row?.doc ?? null;
  const { held, merged } = BODY_DOCS.merge(prior, whole.blocks, bytesFromBase64(sync.update));
  let doc = held;
  let landed = false;
  let kind: SyncKind = "synced";

  if (merged !== null) {
    if (merged.blocks === null) {
      kind = "too-large";
    } else if (bodyBytes(merged.blocks) > BODY_MAX_BYTES) {
      kind = "full";
    } else if (sameBody(merged.blocks, whole.blocks)) {
      doc = merged.state;
    } else {
      const { blocks, state } = merged;

      const landing = await scope.attempt(
        async (nested) =>
          await landFile(nested, {
            before: whole.file,
            body: blocks,
            doc: state,
            fields: whole.file.fields,
            fileId,
          }),
      );

      if (landing.ok) {
        doc = state;
        landed = true;
      } else {
        kind = landing.refusal.kind === "blob-missing" ? "file-missing" : "full";
      }
    }
  }

  if (!landed && doc !== prior) {
    await scope.tx.update(fileBody).set({ doc }).where(bodyIs(scope, fileId));
  }

  const reply = BODY_DOCS.reply(doc, bytesFromBase64(sync.vector));

  return {
    kind,
    update: base64FromBytes(reply.update),
    vector: base64FromBytes(reply.vector),
  } satisfies BodySynced;
};
