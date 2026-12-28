import { z } from "zod";

export const isoTimeSchema = z.iso.datetime();

/** The longest text one call carries. */
export const TEXT_MAX = 4_000_000;

const syncModeSchema = z.enum(["read-only", "two-way"]);

export type SyncMode = z.infer<typeof syncModeSchema>;

const syncStateSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("not-set-up") }),
  z.object({ kind: z.literal("catching-up"), problem: z.string().nullable() }),
  z.object({ kind: z.literal("synced") }),
  z.object({ kind: z.literal("paused"), reason: z.string() }),
]);

export type SyncState = z.infer<typeof syncStateSchema>;

export const syncStatusSchema = z.object({
  lastSyncedAt: isoTimeSchema.nullable(),
  mode: syncModeSchema,
  sync: syncStateSchema,
});

export const vaultStatusSchema = syncStatusSchema.extend({
  signedIn: z.boolean(),
  vaultName: z.string().nullable(),
});

export type VaultStatus = z.infer<typeof vaultStatusSchema>;

export const obsidianSignInSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("signed-in") }),
  z.object({ kind: z.literal("needs-code") }),
  z.object({ kind: z.literal("refused"), message: z.string() }),
]);

export type ObsidianSignIn = z.infer<typeof obsidianSignInSchema>;

export const signInToObsidianInput = z.strictObject({
  code: z.string().trim().max(20),
  email: z.email("Enter the email you use for Obsidian"),
  password: z.string().min(1, "Enter your Obsidian password").max(1000),
});

export const chooseVaultInput = z.strictObject({
  encryptionPassword: z.string().max(1000),
  vaultId: z.string().min(1, "Choose a vault"),
});

export const setSyncModeInput = z.strictObject({ mode: syncModeSchema });

const pageSchema = z.strictObject({
  article: z.string().max(TEXT_MAX).default(""),
  description: z.string().max(2000).optional(),
  savedAt: z.iso.datetime({ offset: true }).optional(),
  tags: z.array(z.string().min(1).max(100)).max(100).default([]),
  title: z.string().max(1000).default(""),
  url: z.url({ protocol: /^https?$/u }).max(4000),
});

/**
 * A page somebody asks to save. With neither `article` nor `html`, the site reads the page at `url`.
 */
export const savePageInput = pageSchema.extend({
  /** The page as its browser showed it, signed in where they are. */
  html: z.string().max(TEXT_MAX).optional(),
});

export type SavePageInput = z.infer<typeof savePageInput>;

export const saveLinkInput = savePageInput.pick({ tags: true, url: true });

export type SaveLinkInput = z.infer<typeof saveLinkInput>;

/** Beside the note, which names an image `images/<name>`. */
export const IMAGES_FOLDER = "images";

/** The most images a page keeps. */
export const PAGE_IMAGES_MAX = 80;

/** A page as the vault keeps it. */
export const savedPageSchema = pageSchema.extend({
  author: z.string().max(1000).optional(),
  images: z
    .array(z.object({ data: z.base64(), name: z.string().regex(/^[a-f0-9]{16}\.webp$/u) }))
    .max(PAGE_IMAGES_MAX)
    .default([]),
  published: z.string().max(100).optional(),
});

export type SavedPage = z.infer<typeof savedPageSchema>;

/** `created` is false for a link that has its note already. */
export const savedNoteSchema = z.object({ created: z.boolean(), path: z.string() });

const accessKeyKindSchema = z.enum(["save", "vault"]);

export type AccessKeyKind = z.infer<typeof accessKeyKindSchema>;

const accessKeySchema = z.object({
  createdAt: z.date(),
  id: z.uuid(),
  kind: accessKeyKindSchema,
  name: z.string(),
  usedAt: z.date().nullable(),
});

export type AccessKey = z.infer<typeof accessKeySchema>;

export const createKeyInput = z.strictObject({
  kind: accessKeyKindSchema,
  name: z.string().trim().min(1, "Say what the key is for").max(60, "Name is too long"),
});

export const deleteKeyInput = z.strictObject({ id: z.uuid() });

const assistantSchema = z.object({
  canChange: z.boolean(),
  connectedAt: z.date(),
  id: z.string(),
  name: z.string(),
});

export const disconnectAssistantInput = z.strictObject({ id: z.string().min(1) });

/** What the site knows by itself, without waking the engine. */
export const vaultOverviewSchema = z.object({
  assistants: z.array(assistantSchema),
  connectorUrl: z.string(),
  keys: z.array(accessKeySchema),
  saveUrl: z.string(),
});

export type VaultOverview = z.infer<typeof vaultOverviewSchema>;
