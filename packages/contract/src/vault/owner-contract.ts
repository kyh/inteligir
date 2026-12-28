import { error } from "@orpc/contract";
import { z } from "zod";

import { protectedBase } from "../base.ts";
import {
  chooseVaultInput,
  obsidianSignInSchema,
  savedNoteSchema,
  saveLinkInput,
  setSyncModeInput,
  signInToObsidianInput,
  vaultStatusSchema,
} from "./vault-schema.ts";

/** Nothing is wrong with the call: the vault takes none like it just now. */
export const VaultUnavailableError = error("SERVICE_UNAVAILABLE", {
  message: "The vault can't be reached right now. Try again in a minute.",
});

export const vaultBase = protectedBase.errors({
  [VaultUnavailableError.code]: VaultUnavailableError,
  /** The call itself can't be done; the message says why, in words for whoever asked. */
  UNPROCESSABLE_CONTENT: { message: "The vault couldn't take that." },
});

export const doneSchema = z.object({ done: z.literal(true) });

/** Saving a web page by its link, for the owner and for an assistant alike. */
export const savePageContract = vaultBase.input(saveLinkInput).output(savedNoteSchema);

/** What the vault's owner does on the dashboard, and the engine that keeps the vault carries out. */
export const ownerContract = {
  obsidian: {
    chooseVault: vaultBase.input(chooseVaultInput).output(doneSchema),
    listVaults: vaultBase.output(
      z.object({ vaults: z.array(z.object({ id: z.string(), name: z.string() })) }),
    ),
    signIn: vaultBase.input(signInToObsidianInput).output(obsidianSignInSchema),
  },
  status: vaultBase.output(vaultStatusSchema),
  sync: {
    downloadAgain: vaultBase.output(doneSchema),
    setMode: vaultBase.input(setSyncModeInput).output(doneSchema),
  },
};
