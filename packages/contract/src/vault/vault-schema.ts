import { z } from "zod";

export const isoTimeSchema = z.iso.datetime();

const PAGE_MAX = 4_000_000;

/** The largest text file the vault takes, in bytes: Vercel lets one request carry 4.5 MB. */
export const FILE_MAX_BYTES = 2_000_000;

/** The largest attachment the vault takes, in bytes: a picture, a PDF or any other file that isn't text. */
export const ATTACHMENT_MAX_BYTES = 5_000_000;

const pageSchema = z.strictObject({
  article: z.string().max(PAGE_MAX).default(""),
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
  html: z.string().max(PAGE_MAX).optional(),
});

export type SavePageInput = z.infer<typeof savePageInput>;

export const saveLinkInput = savePageInput.pick({ tags: true, url: true });

export type SaveLinkInput = z.infer<typeof saveLinkInput>;

/** `created` is false for a link that has its note already. */
export const savedNoteSchema = z.object({ created: z.boolean(), path: z.string() });

const accessKeyKindSchema = z.enum(["hook", "save", "sync", "vault"]);

/**
 * `sync` is a device with the Obsidian plugin, `vault` an agent, `save` an app that adds pages, and
 * `hook` a webhook, whose key is the end of its address.
 */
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

export const vaultOverviewSchema = z.object({
  assistants: z.array(assistantSchema),
  connectorUrl: z.string(),
  account: z.object({ email: z.string(), username: z.string() }),
  files: z.int().min(0),
  /** Where webhooks are: each address ends in its key. */
  hooksUrl: z.string(),
  keys: z.array(accessKeySchema),
  /** The site a device connects to. */
  siteUrl: z.string(),
  saveUrl: z.string(),
});

export type VaultOverview = z.infer<typeof vaultOverviewSchema>;
