import { z } from "zod";

import { doneSchema, ownerContract, vaultBase } from "./owner-contract.ts";
import { isoTimeSchema, savePageInput, syncStatusSchema, TEXT_MAX } from "./vault-schema.ts";

const vaultPath = z
  .string()
  .min(1)
  .describe("The file's path in the vault, spelled as the other tools answered it.");

const folder = z.string().default("").describe("Only this folder. Leave out for the whole vault.");

const limitOf = (fallback: number, max: number) =>
  z.int().min(1).max(max).default(fallback).describe("How many to answer.");

const pathAnswer = z.object({ path: z.string() });
const textAnswer = z.object({ path: z.string(), version: z.string() });

/** What an assistant does in the vault. */
export const vaultToolsContract = {
  notes: {
    create: vaultBase
      .input(
        z.object({
          path: z.string().min(1).describe("Where it goes, such as Projects/Garden.md."),
          text: z.string().max(TEXT_MAX),
        }),
      )
      .output(textAnswer),
    delete: vaultBase.input(z.object({ path: vaultPath })).output(pathAnswer),
    edit: vaultBase
      .input(
        z.object({
          edits: z
            .array(z.object({ newText: z.string().max(TEXT_MAX), oldText: z.string() }))
            .min(1)
            .max(100),
          path: vaultPath,
          version: z.string().describe("The version read_note answered."),
        }),
      )
      .output(textAnswer),
    list: vaultBase.input(z.object({ folder, limit: limitOf(100, 1000) })).output(
      z.object({
        files: z.array(
          z.object({ bytes: z.int().min(0), modified: isoTimeSchema, path: z.string() }),
        ),
        total: z.int().min(0),
      }),
    ),
    move: vaultBase
      .input(
        z.object({
          from: vaultPath,
          to: z.string().min(1).describe("The new path, with its extension."),
        }),
      )
      .output(pathAnswer),
    read: vaultBase
      .input(
        z.object({
          from: z.int().min(0).default(0).describe("The character to start at."),
          path: vaultPath,
        }),
      )
      .output(textAnswer.extend({ next: z.int().nullable(), text: z.string() })),
    search: vaultBase
      .input(z.object({ folder, limit: limitOf(20, 100), query: z.string().min(1) }))
      .output(
        z.object({ hits: z.array(z.object({ lines: z.array(z.string()), path: z.string() })) }),
      ),
  },
  syncStatus: vaultBase.output(syncStatusSchema),
};

/**
 * What the engine answers. It runs beside the vault's files, away from the site, and only
 * `@repo/service` calls it.
 */
export const vaultEngineContract = {
  engine: {
    /** The one call that doesn't wake the sync. */
    health: vaultBase.output(z.object({ build: z.string() })),
    stop: vaultBase.output(doneSchema),
  },
  owner: ownerContract,
  savePage: vaultBase
    .input(savePageInput)
    .output(z.object({ created: z.boolean(), path: z.string() })),
  tools: vaultToolsContract,
};
