import { error } from "@orpc/contract";
import { z } from "zod";

import { NotFoundError, signedBase } from "./v1-errors.ts";

/** The call itself can't be done; the message says why, in words for whoever asked. */
const VaultRefusedError = error("UNPROCESSABLE_CONTENT", {
  message: "The vault couldn't take that.",
});

/** Nothing is wrong with the call: the vault takes none like it just now. */
export const VaultUnavailableError = error("SERVICE_UNAVAILABLE", {
  message: "The vault can't be reached right now. Try again in a minute.",
});

const vaultBase = signedBase.errors({
  [VaultRefusedError.code]: VaultRefusedError,
  [VaultUnavailableError.code]: VaultUnavailableError,
});

const done = z.object({ done: z.literal(true) });

const isoTime = z.iso.datetime();

const syncModeSchema = z.enum(["read-only", "two-way"]);

export type SyncMode = z.infer<typeof syncModeSchema>;

const syncStateSchema = z.discriminatedUnion("kind", [
  /** Nobody signed in to Obsidian, or no vault was picked. */
  z.object({ kind: z.literal("not-set-up") }),
  /** Not yet level with Obsidian's servers since it last woke. */
  z.object({ kind: z.literal("catching-up"), problem: z.string().nullable() }),
  z.object({ kind: z.literal("synced") }),
  /** Stopped until the person says to go on. */
  z.object({ kind: z.literal("paused"), reason: z.string() }),
]);

export type SyncState = z.infer<typeof syncStateSchema>;

const backupStateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("off") }),
  z.object({
    kind: z.literal("on"),
    lastPushedAt: isoTime.nullable(),
    problem: z.string().nullable(),
    repository: z.string(),
  }),
]);

export type BackupState = z.infer<typeof backupStateSchema>;

const syncStatusSchema = z.object({
  lastSyncedAt: isoTime.nullable(),
  mode: syncModeSchema,
  sync: syncStateSchema,
});

const vaultStatusSchema = syncStatusSchema.extend({
  backup: backupStateSchema,
  signedIn: z.boolean(),
  vaultName: z.string().nullable(),
});

export type VaultStatus = z.infer<typeof vaultStatusSchema>;

const obsidianSignInSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("signed-in") }),
  z.object({ kind: z.literal("needs-code") }),
  z.object({ kind: z.literal("refused"), message: z.string() }),
]);

export type ObsidianSignIn = z.infer<typeof obsidianSignInSchema>;

const REPOSITORY = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/u;

/** What the vault's owner does on its page, and the engine that keeps the vault carries out. */
const ownerContract = {
  backup: {
    clear: vaultBase.output(done),
    set: vaultBase
      .input(
        z.strictObject({
          repository: z.string().trim().regex(REPOSITORY, "Use https://github.com/you/repository."),
          token: z.string().trim().min(1).max(500),
        }),
      )
      .output(done),
  },
  obsidian: {
    chooseVault: vaultBase
      .input(
        z.strictObject({ encryptionPassword: z.string().max(1000), vaultId: z.string().min(1) }),
      )
      .output(done),
    listVaults: vaultBase.output(
      z.object({ vaults: z.array(z.object({ id: z.string(), name: z.string() })) }),
    ),
    signIn: vaultBase
      .input(
        z.strictObject({
          code: z.string().trim().max(20),
          email: z.email(),
          password: z.string().min(1).max(1000),
        }),
      )
      .output(obsidianSignInSchema),
  },
  status: vaultBase.output(vaultStatusSchema),
  sync: {
    downloadAgain: vaultBase.output(done),
    resume: vaultBase.output(done),
    setMode: vaultBase.input(z.strictObject({ mode: syncModeSchema })).output(done),
  },
};

const TEXT_MAX = 4_000_000;

const vaultPath = z
  .string()
  .min(1)
  .describe("The file's path in the vault, spelled as the other tools answered it.");

const folder = z.string().default("").describe("Only this folder. Leave out for the whole vault.");

const limitOf = (fallback: number, max: number) =>
  z.int().min(1).max(max).default(fallback).describe("How many to answer.");

const version = z.string().describe("A version from list_versions.");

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
        files: z.array(z.object({ bytes: z.int().min(0), modified: isoTime, path: z.string() })),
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
  versions: {
    list: vaultBase.input(z.object({ limit: limitOf(20, 200), path: vaultPath.optional() })).output(
      z.object({
        versions: z.array(
          z.object({
            at: z.string(),
            by: z.string(),
            change: z.string(),
            version: z.string(),
          }),
        ),
      }),
    ),
    read: vaultBase
      .input(z.object({ path: vaultPath, version }))
      .output(textAnswer.extend({ text: z.string() })),
    restore: vaultBase.input(z.object({ path: vaultPath, version })).output(pathAnswer),
    restoreVault: vaultBase
      .input(z.object({ version }))
      .output(z.object({ removed: z.int().min(0), restored: z.int().min(0) })),
  },
};

const pageSchema = z.strictObject({
  /** The readable article, as Markdown. */
  article: z.string().max(TEXT_MAX).default(""),
  description: z.string().max(2000).optional(),
  savedAt: z.iso.datetime({ offset: true }).optional(),
  tags: z.array(z.string().min(1).max(100)).max(100).default([]),
  title: z.string().max(1000).default(""),
  url: z.url({ protocol: /^https?$/u }).max(4000),
});

/**
 * A page somebody asks to save: the extension, an import, a phone. With neither `article` nor `html`,
 * the server reads the page at `url`.
 */
export const savePageAskSchema = pageSchema.extend({
  /** The page as its browser showed it, signed in where they are. */
  html: z.string().max(TEXT_MAX).optional(),
});

export type SavePageAsk = z.infer<typeof savePageAskSchema>;

const PAGE_IMAGES_MAX = 80;

/** Beside the note, which names an image `images/<name>`. */
export const IMAGES_FOLDER = "images";

/** The page as the vault keeps it. */
const savedPageSchema = pageSchema.extend({
  author: z.string().max(1000).optional(),
  images: z
    .array(
      z.object({
        data: z.base64(),
        name: z.string().regex(/^[a-f0-9]{16}\.webp$/u),
      }),
    )
    .max(PAGE_IMAGES_MAX)
    .default([]),
  published: z.iso.date().optional(),
});

export type SavedPage = z.infer<typeof savedPageSchema>;

/**
 * What the engine answers. It runs beside the vault's files, away from the site, and only
 * `@repo/service` calls it.
 */
export const vaultEngineContract = {
  engine: {
    /** The one call that doesn't wake the sync. */
    health: vaultBase.output(z.object({ build: z.string() })),
    stop: vaultBase.output(done),
  },
  owner: ownerContract,
  savePage: vaultBase
    .input(savedPageSchema)
    .output(z.object({ created: z.boolean(), path: z.string() })),
  tools: vaultToolsContract,
};

const saveKeySchema = z.object({
  createdAt: z.number().int(),
  id: z.string(),
  name: z.string(),
  usedAt: z.number().int().nullable(),
});

const vaultOverviewSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("off") }),
  z.object({
    connectorUrl: z.string(),
    kind: z.literal("on"),
    saveKeys: z.array(saveKeySchema),
    saveUrl: z.string(),
  }),
]);

export const vaultContract = {
  ...ownerContract,
  /** What the site knows by itself, without waking the engine. */
  overview: vaultBase.output(vaultOverviewSchema),
  /** Deletes the server's copy, its history and the Obsidian sign-in. Obsidian keeps its own. */
  remove: vaultBase.output(done),
  saveKeys: {
    create: vaultBase
      .input(z.strictObject({ name: z.string().trim().min(1).max(60) }))
      .output(z.object({ key: z.string() })),
    delete: vaultBase
      .errors({ [NotFoundError.code]: NotFoundError })
      .input(z.strictObject({ id: z.string().min(1) }))
      .output(done),
  },
  turnOn: vaultBase.output(done),
};

/** Whom the engine records a change under, percent-encoded. */
export const VAULT_BY_HEADER = "x-vault-by";
