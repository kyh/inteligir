import { z } from "zod";

import { notesContract, savePageContract } from "./tools-contract.ts";
import { doneSchema, vaultBase } from "./vault-base.ts";
import {
  createKeyInput,
  deleteKeyInput,
  disconnectAssistantInput,
  vaultOverviewSchema,
} from "./vault-schema.ts";

/** What the dashboard calls. */
export const vaultContract = {
  assistants: { disconnect: vaultBase.input(disconnectAssistantInput).output(doneSchema) },
  keys: {
    create: vaultBase.input(createKeyInput).output(z.object({ key: z.string() })),
    delete: vaultBase.input(deleteKeyInput).output(doneSchema),
  },
  notes: notesContract,
  overview: vaultBase.output(vaultOverviewSchema),
  /** Deletes the site's copy and disconnects every device. The vault on them stays. */
  remove: vaultBase.output(doneSchema),
  savePage: savePageContract,
};
