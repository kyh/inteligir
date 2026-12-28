import { z } from "zod";

import { doneSchema, ownerContract, savePageContract, vaultBase } from "./owner-contract.ts";
import {
  createKeyInput,
  deleteKeyInput,
  disconnectAssistantInput,
  vaultOverviewSchema,
} from "./vault-schema.ts";

/** What the dashboard calls. */
export const vaultContract = {
  ...ownerContract,
  assistants: { disconnect: vaultBase.input(disconnectAssistantInput).output(doneSchema) },
  keys: {
    create: vaultBase.input(createKeyInput).output(z.object({ key: z.string() })),
    delete: vaultBase.input(deleteKeyInput).output(doneSchema),
  },
  overview: vaultBase.output(vaultOverviewSchema),
  /** Deletes the server's copy and its Obsidian sign-in. Obsidian keeps its own. */
  remove: vaultBase.output(doneSchema),
  savePage: savePageContract,
};
