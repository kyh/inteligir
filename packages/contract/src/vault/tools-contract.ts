import { z } from "zod";

import { vaultBase } from "./vault-base.ts";
import { isoTimeSchema, FILE_MAX_BYTES, savedNoteSchema, saveLinkInput } from "./vault-schema.ts";

const vaultPath = z
  .string()
  .min(1)
  .describe("The file's path in the vault, spelled as the other tools answered it.");

const folder = z.string().default("").describe("Only this folder. Leave out for the whole vault.");

const limitOf = (fallback: number, max: number) =>
  z.int().min(1).max(max).default(fallback).describe("How many to answer.");

const pathAnswer = z.object({ path: z.string() });
const textAnswer = z.object({ path: z.string(), version: z.string() });

export const searchNotesContract = vaultBase
  .input(z.object({ folder, limit: limitOf(20, 100), query: z.string().min(1).max(1000) }))
  .output(z.object({ hits: z.array(z.object({ lines: z.array(z.string()), path: z.string() })) }));

/** `ready` is false while notes are being read for their meaning, and what is related may still change. */
export const relatedNotesContract = vaultBase
  .input(z.object({ limit: limitOf(10, 50), path: vaultPath }))
  .output(
    z.object({
      notes: z.array(
        z.object({
          passage: z.string().describe("The part of the note that is nearest."),
          path: z.string(),
        }),
      ),
      ready: z.boolean(),
    }),
  );

const openNoteSchema = textAnswer.extend({ next: z.int().nullable(), text: z.string() });

/** A note as it was read. `next` is where its next part starts, null when this is all of it. */
export type OpenNote = z.infer<typeof openNoteSchema>;

const readNoteContract = vaultBase
  .input(
    z.object({
      from: z.int().min(0).default(0).describe("The character to start at."),
      path: vaultPath,
    }),
  )
  .output(openNoteSchema);

const createNoteContract = vaultBase
  .input(
    z.object({
      path: z.string().min(1).describe("Where it goes, such as Projects/Garden.md."),
      text: z.string().max(FILE_MAX_BYTES),
    }),
  )
  .output(textAnswer);

/** What the owner does with their notes on the site. */
export const notesContract = {
  create: createNoteContract,
  read: readNoteContract,
  recent: vaultBase.output(
    z.object({
      notes: z.array(z.object({ modified: isoTimeSchema, path: z.string() })),
      total: z.int().min(0),
    }),
  ),
  /** Writes the note over the version that was read, and answers null when that isn't the one here. */
  save: vaultBase
    .input(z.object({ path: vaultPath, text: z.string().max(FILE_MAX_BYTES), version: z.string() }))
    .output(z.object({ version: z.string().nullable() })),
  search: searchNotesContract,
};

/** Saving a web page by its link, for the owner and for an assistant alike. */
export const savePageContract = vaultBase.input(saveLinkInput).output(savedNoteSchema);

/** What an assistant does in the vault. */
export const vaultToolsContract = {
  notes: {
    create: createNoteContract,
    delete: vaultBase.input(z.object({ path: vaultPath })).output(pathAnswer),
    edit: vaultBase
      .input(
        z.object({
          edits: z
            .array(z.object({ newText: z.string().max(FILE_MAX_BYTES), oldText: z.string() }))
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
    read: readNoteContract,
    related: relatedNotesContract,
    search: searchNotesContract,
  },
  savePage: savePageContract,
  syncStatus: vaultBase.output(
    z.object({
      devices: z.array(z.object({ lastSyncedAt: isoTimeSchema.nullable(), name: z.string() })),
      files: z.int().min(0),
    }),
  ),
};
