import { error } from "@orpc/contract";
import { z } from "zod";

import { signedBase } from "./v1-errors.ts";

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
  /** Stopped until the person has the vault downloaded again. */
  z.object({ kind: z.literal("paused"), reason: z.string() }),
]);

export type SyncState = z.infer<typeof syncStateSchema>;

const syncStatusSchema = z.object({
  lastSyncedAt: isoTime.nullable(),
  mode: syncModeSchema,
  sync: syncStateSchema,
});

const vaultStatusSchema = syncStatusSchema.extend({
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

/** What the vault's owner does on its page, and the engine that keeps the vault carries out. */
const ownerContract = {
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

const savedAnswerSchema = z.object({
  /** False for a link that has its note already. */
  created: z.boolean(),
  path: z.string(),
});

/** Saving a page by its link, which the site reads. */
export const savePageContract = vaultBase
  .input(savePageAskSchema.pick({ tags: true, url: true }))
  .output(savedAnswerSchema);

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
  savePage: vaultBase.input(savedPageSchema).output(savedAnswerSchema),
  tools: vaultToolsContract,
};

/** What a key opens: the whole vault, for an assistant, or only the saving of a page. */
const accessKeyKindSchema = z.enum(["save", "vault"]);

export type AccessKeyKind = z.infer<typeof accessKeyKindSchema>;

const accessKeySchema = z.object({
  createdAt: z.number().int(),
  id: z.string(),
  kind: accessKeyKindSchema,
  name: z.string(),
  usedAt: z.number().int().nullable(),
});

export type AccessKey = z.infer<typeof accessKeySchema>;

/** An assistant the owner signed in to the connector. */
const assistantSchema = z.object({
  canChange: z.boolean(),
  connectedAt: z.number().int(),
  id: z.string(),
  name: z.string(),
});

/** What the site knows by itself, without waking the engine. */
const overviewSchema = z.object({
  assistants: z.array(assistantSchema),
  connectorUrl: z.string(),
  keys: z.array(accessKeySchema),
  saveUrl: z.string(),
});

export type VaultOverview = z.infer<typeof overviewSchema>;

const byId = z.strictObject({ id: z.string().min(1) });

export const vaultContract = {
  ...ownerContract,
  assistants: { disconnect: vaultBase.input(byId).output(done) },
  keys: {
    create: vaultBase
      .input(z.strictObject({ kind: accessKeyKindSchema, name: z.string().trim().min(1).max(60) }))
      .output(z.object({ key: z.string() })),
    delete: vaultBase.input(byId).output(done),
  },
  overview: vaultBase.output(overviewSchema),
  /** Deletes the server's copy and its Obsidian sign-in. Obsidian keeps its own. */
  remove: vaultBase.output(done),
  savePage: savePageContract,
};
