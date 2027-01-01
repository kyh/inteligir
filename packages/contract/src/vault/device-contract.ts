import type { RouterContractClient } from "@orpc/contract";
import { z } from "zod";

import { relatedNotesContract, searchNotesContract } from "./tools-contract.ts";
import { doneSchema, vaultBase } from "./vault-base.ts";
import { ATTACHMENT_MAX_BYTES, FILE_MAX_BYTES, isoTimeSchema } from "./vault-schema.ts";

/** The most files one call sends or reads. */
export const FILES_MAX = 200;

/** The most bytes of an attachment one call carries: base64 makes them a third longer. */
export const PART_MAX_BYTES = 2_500_000;

const PART_MAX_LENGTH = Math.ceil(PART_MAX_BYTES / 3) * 4;

const PATH_MAX = 4000;

const hashSchema = z.string().regex(/^[a-f0-9]{64}$/u);

const vaultFileSchema = z.discriminatedUnion("kind", [
  z.object({ hash: hashSchema, kind: z.literal("text"), path: z.string(), text: z.string() }),
  z.object({
    bytes: z.int().min(0),
    data: z.base64(),
    hash: hashSchema,
    kind: z.literal("attachment"),
    path: z.string(),
  }),
  z.object({ kind: z.literal("deleted"), path: z.string() }),
]);

/**
 * A file as the site has it. An attachment is any file that isn't text. Its `data` is the first of its
 * `bytes`, and `part` answers the rest.
 */
export type VaultFile = z.infer<typeof vaultFileSchema>;

const changedFileSchema = z.object({
  base: hashSchema.nullable(),
  modified: isoTimeSchema,
  path: z.string().max(PATH_MAX),
});

const deviceChangeSchema = z.union([
  changedFileSchema.extend({ text: z.string().max(FILE_MAX_BYTES).nullable() }),
  changedFileSchema.extend({
    bytes: z.int().min(0).max(ATTACHMENT_MAX_BYTES),
    hash: hashSchema,
  }),
]);

/**
 * One file as a device changed it: its `text`, null once it is deleted there, or the `hash` of an
 * attachment. `base` is the hash, SHA-256 in hex, it had when device and site last agreed, null when
 * they never did.
 */
export type DeviceChange = z.infer<typeof deviceChangeSchema>;

const sentSchema = z.object({
  answer: z.enum(["behind", "kept", "refused", "wanted"]),
  path: z.string(),
});

/** The longest topic a page is written on. */
export const TOPIC_MAX = 200;

const meaningOverviewSchema = z.object({
  notes: z.int().min(0),
  on: z.boolean(),
  problem: z.string().nullable(),
  read: z.int().min(0),
});

/**
 * Whether search by meaning is on, and how many of the vault's notes are read for it. `problem` is why
 * reading them stopped, or null.
 */
export type MeaningOverview = z.infer<typeof meaningOverviewSchema>;

/** What the Obsidian plugin asks, with its device's own key. */
export const deviceContract = {
  /** `device` is what its key was named. */
  about: vaultBase.output(z.object({ device: z.string(), files: z.int().min(0) })),
  /** What changed since `after`, oldest first. Ask again from `last` while there is `more`. */
  changes: vaultBase.input(z.object({ after: z.int().min(0) })).output(
    z.object({
      files: z.array(z.object({ hash: hashSchema.nullable(), path: z.string() })),
      last: z.int().min(0),
      more: z.boolean(),
    }),
  ),
  meaning: {
    overview: vaultBase.output(meaningOverviewSchema),
    /** On has a model read every note, and what it made of them is deleted once off. */
    turn: vaultBase.input(z.strictObject({ on: z.boolean() })).output(doneSchema),
  },
  notes: { related: relatedNotesContract, search: searchNotesContract },
  /** An attachment's bytes after the first `from`, while it is still the one with this hash. */
  part: vaultBase
    .input(z.object({ from: z.int().min(0), hash: hashSchema, path: z.string().max(PATH_MAX) }))
    .output(z.object({ data: z.base64().nullable() })),
  /** These files as they are now. Those that don't fit one answer are left out: ask again. */
  read: vaultBase
    .input(z.object({ paths: z.array(z.string().max(PATH_MAX)).min(1).max(FILES_MAX) }))
    .output(z.object({ files: z.array(vaultFileSchema) })),
  /**
   * Each file is kept only when the site still has its `base`. `behind` says the site has a version
   * the device hasn't seen, and kept that. `refused` says it takes no such file, because of its name
   * or its size. `wanted` says it has no attachment with that hash: upload it, then send the change
   * again.
   */
  send: vaultBase
    .input(z.object({ changes: z.array(deviceChangeSchema).min(1).max(FILES_MAX) }))
    .output(z.object({ files: z.array(sentSchema) })),
  /** A part of an attachment, which waits a day for the change that names its hash. */
  upload: vaultBase
    .input(
      z.object({
        data: z.base64().max(PART_MAX_LENGTH),
        hash: hashSchema,
        position: z
          .int()
          .min(0)
          .max(Math.ceil(ATTACHMENT_MAX_BYTES / PART_MAX_BYTES) - 1),
      }),
    )
    .output(doneSchema),
  topics: {
    /**
     * Has a model write a page on a topic from the notes about it. Not `written` when there is one
     * at `path` already: that is replaced only when asked `again`.
     */
    write: vaultBase
      .input(z.strictObject({ again: z.boolean(), topic: z.string().trim().min(1).max(TOPIC_MAX) }))
      .output(z.object({ path: z.string(), written: z.boolean() })),
  },
};

export type DeviceClient = RouterContractClient<typeof deviceContract>;
