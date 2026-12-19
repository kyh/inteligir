import { base64FromBytes, bytesFromBase64 } from "@repo/contract/bytes";
import type { V1Client } from "@repo/contract/rpc/v1-contract";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import {
  docOfState,
  layBlocksOnDoc,
  stateOfDoc,
  updateSince,
  vectorOfDoc,
} from "@repo/editor/headless/body/body-doc";

type Files = Pick<V1Client["workspace"]["files"], "syncBody">;

const NOTHING = docOfState(null);
export const EMPTY_UPDATE = base64FromBytes(stateOfDoc(NOTHING));
export const EMPTY_VECTOR = base64FromBytes(vectorOfDoc(NOTHING));

/** Opens a note's document as a device does: what the server holds, and its vector. */
export const openBody = async (files: Files, id: string) => {
  const opened = await files.syncBody({ id, update: EMPTY_UPDATE, vector: EMPTY_VECTOR });

  if (opened.kind === "deleted") {
    return null;
  }

  return {
    doc: docOfState(bytesFromBase64(opened.update)),
    vector: bytesFromBase64(opened.vector),
  };
};

/** Types blocks into a note as a device's editor would, and sends what the server lacks. */
export const typeBody = async (files: Files, id: string, blocks: readonly BodyBlock[]) => {
  const opened = await openBody(files, id);

  if (opened === null) {
    return await files.syncBody({ id, update: EMPTY_UPDATE, vector: EMPTY_VECTOR });
  }

  layBlocksOnDoc(opened.doc, blocks);

  return await files.syncBody({
    id,
    update: base64FromBytes(updateSince(opened.doc, opened.vector)),
    vector: base64FromBytes(vectorOfDoc(opened.doc)),
  });
};
