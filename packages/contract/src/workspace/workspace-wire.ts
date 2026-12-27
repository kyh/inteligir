import { z } from "zod";

import {
  fileScopeSchema,
  WORKSPACE_SELECTION_MAX,
  workspaceScopeSchema,
} from "../workspace-scope.ts";
import { FILE_KINDS } from "../files/file-kind.ts";
import { utf8ByteLength } from "../bytes.ts";
import { fileCardSchema } from "./derive-file.ts";
import { instant, workspaceFileFieldsSchema } from "./workspace-file.ts";
import {
  workspaceBlockSchema,
  workspaceSectionSchema,
  storableBlockSchema,
} from "./workspace-nodes.ts";
import { listingSortSchema } from "./listing-sort.ts";
import { viewSchema } from "./views.ts";

export const idSchema = z.uuid();
export const newIdSchema = z.uuidv7();
export const opIdSchema = z.uuid();
const eventIdSchema = z.string().min(1).max(128);

export const seqSchema = z.number().int().nonnegative();
const isoInstant = z.iso.datetime();
export const isoDate = z.iso.date();
export const count = z.number().int().nonnegative();

export const cursorSchema = z.number().int().nonnegative();

export const WRITE_OPS_MAX = 10_000;
export const BULK_FILES_MAX = 100;
export const MARKDOWN_MAX = 1_000_000;
export const BODY_MAX_BYTES = 1024 * 1024;
export const bodyBytes = (blocks: readonly unknown[]) => utf8ByteLength(JSON.stringify(blocks));
const AGENT_SELECTION_MAX = 4000;
export const MESSAGE_MAX = 20_000;
export const FILING_RULES_MAX = 65_536;

export const PAGE_MAX = 50;
export const LISTING_PAGE_MAX = 1000;

const fileFieldsRowSchema = z.object(workspaceFileFieldsSchema.shape);

export const liveFileRowSchema = z.object({
  card: fileCardSchema,
  fields: fileFieldsRowSchema,
  id: idSchema,
  seq: seqSchema,
  updatedAt: instant,
});

export const FOLDER_NAME_MAX = 255;

export const folderNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(FOLDER_NAME_MAX)
  .refine((name) => !name.includes("/"), { error: "holds a /" });

export const folderPathNames = (path: string) =>
  path
    .split("/")
    .map((segment) => segment.trim())
    .filter((name) => name !== "");

export const THREAD_STATUSES = ["idle", "running"] as const;

export const threadRowSchema = z.object({
  createdAt: instant,
  id: idSchema,
  status: z.enum(THREAD_STATUSES),
  title: z.string(),
  updatedAt: instant,
});

export const threadAnswerSchema = z.object({
  status: z.enum(THREAD_STATUSES),
  threadId: idSchema,
});

export const threadEventRowSchema = z.object({
  at: instant,
  event: z.json(),
  eventId: eventIdSchema,
  threadId: idSchema,
  type: z.string().min(1),
});

export const threadStreamEventSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("event"), row: threadEventRowSchema }),
  z.object({ kind: z.literal("draft"), text: z.string() }),
  z.object({ kind: z.literal("caughtUp") }),
]);

export const workspaceMovedSchema = z.object({
  tree: z.boolean(),
  files: z.union([z.literal("all"), z.array(z.object({ id: idSchema, seq: seqSchema }))]),
  threads: z.union([z.literal("all"), z.array(idSchema)]),
});

// Where a device listens for change notices: a Realtime channel whose name only a signed-in device
// learns. A notice carries the head alone, so the device then asks what moved.
export const MOVED_EVENT = "moved";

export const liveNoticesSchema = z.object({ key: z.string(), topic: z.string(), url: z.url() });

export type LiveNotices = z.output<typeof liveNoticesSchema>;

export const bodyBlockSchema = z.object({
  block: workspaceBlockSchema,
  section: workspaceSectionSchema,
});

export const newBodyBlockSchema = z.strictObject({
  block: storableBlockSchema,
  section: workspaceSectionSchema,
});

export const bodyVersionSchema = z.number().int().positive();

export const bodyWriteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("saved"), seq: seqSchema, version: bodyVersionSchema }),
  z.object({ kind: z.literal("stale"), version: bodyVersionSchema }),
  z.object({ kind: z.literal("full"), maxBytes: z.number().int().positive() }),
  z.object({ kind: z.literal("deleted") }),
]);

// A note body's Yjs sync: the device sends what the server lacks and its own state vector, and
// hears back what it lacks and the server's vector. A refused update is kept on the device and
// sent again with its next change.
export const bodySyncInputSchema = z.strictObject({
  id: z.uuid(),
  update: z.base64(),
  vector: z.base64(),
});

export const bodySyncedSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.enum(["synced", "full", "too-large", "file-missing"]),
    update: z.base64(),
    vector: z.base64(),
  }),
  z.object({ kind: z.literal("deleted") }),
]);

export type BodySynced = z.output<typeof bodySyncedSchema>;

const editIndex = z.number().int().nonnegative();

export const editRefusalSchema = z.discriminatedUnion("kind", [
  z.object({ edit: editIndex, kind: z.enum(["missing", "section", "too-deep", "unstorable"]) }),
  z.object({ count: z.number().int().positive(), edit: editIndex, kind: z.literal("ambiguous") }),
]);

const fileKindSchema = z.enum(FILE_KINDS);

export const kindsSchema = z.array(fileKindSchema).min(1);

export const listingPageInputSchema = z.strictObject({
  cursor: cursorSchema.default(0),
  kinds: kindsSchema.optional(),
  limit: z.number().int().min(1).max(LISTING_PAGE_MAX),
  meaning: z.boolean().default(false),
  scope: workspaceScopeSchema,
  sort: listingSortSchema.default("saved"),
  words: z.string().trim().min(1).max(500).optional(),
});

export const sweptSchema = z.strictObject({
  except: z.array(idSchema).max(LISTING_PAGE_MAX),
  kinds: kindsSchema.optional(),
  scope: workspaceScopeSchema,
});

export const folderCountSchema = z.object({
  id: idSchema,
  files: count,
  parentId: idSchema.nullable(),
  title: z.string(),
});

const treeChildSchema = z.object({
  id: idSchema,
  kind: fileKindSchema,
  title: z.string(),
});

export const TREE_CHILDREN_MAX = 500;

export const treeChildrenSchema = z.object({
  children: z.array(treeChildSchema),
  more: z.boolean(),
});

export const listedFileSchema = z.object({
  card: fileCardSchema,
  fields: fileFieldsRowSchema,
  id: idSchema,
  seq: seqSchema,
  snippet: z.string().optional(),
  updatedAt: instant,
});

export const responseFormatSchema = z.enum(["concise", "detailed"]);

export const fileSummarySchema = z.object({
  parentId: idSchema.nullable(),
  id: idSchema,
  kind: fileKindSchema,
  pinned: z.boolean(),
  preview: z.string().optional(),
  savedAt: isoInstant,
  site: z.string().nullable().optional(),
  title: z.string(),
  url: z.string().nullable(),
});

export const searchHitSchema = z.object({
  id: idSchema,
  kind: fileKindSchema,
  savedAt: isoInstant,
  snippet: z.string(),
  title: z.string(),
  url: z.string().nullable(),
});

const linkedFileSchema = z.object({ id: idSchema, title: z.string() });

export const attachmentSchema = z.object({
  id: idSchema,
  kind: fileKindSchema,
  originalName: z.string().nullable(),
  originalSha: z.string().nullable(),
  title: z.string(),
});

export const textPageSchema = z.object({
  from: count,
  markdown: z.string(),
  to: count,
  total: count,
});

export const fileReadSchema = z.object({
  attachments: z.array(attachmentSchema),
  fields: z.object({
    aliases: z.array(z.string()).optional(),
    author: z.string().nullable(),
    deletedAt: isoInstant.nullable(),
    description: z.string().nullable(),
    parentId: idSchema.nullable(),
    kind: fileKindSchema,
    ownerId: idSchema.nullable(),
    pinned: z.boolean(),
    properties: z.record(z.string(), z.json()).optional(),
    published: z.string().nullable(),
    reading: z.discriminatedUnion("state", [
      z.object({ state: z.literal("none") }),
      z.object({ at: isoInstant.nullable(), state: z.literal("pending") }),
      z.object({ at: isoInstant, state: z.literal("read") }),
      z.object({ at: isoInstant.nullable(), error: z.string(), state: z.literal("failed") }),
    ]),
    savedAt: isoInstant,
    site: z.string().nullable(),
    title: z.string(),
    url: z.string().nullable(),
  }),
  id: idSchema,
  links: z.object({ in: z.array(linkedFileSchema), out: z.array(linkedFileSchema) }),
  view: textPageSchema.extend({ blockIds: z.array(z.string()).optional() }),
});

export const viewReadSchema = z.object({
  cursor: cursorSchema.nullable(),
  files: z.array(
    fileSummarySchema.extend({
      computed: z.record(z.string(), z.json()).optional(),
      // The label of the group it stands in; a file in two groups is answered once in each.
      group: z.string().optional(),
      properties: z.record(z.string(), z.json()),
    }),
  ),
  groups: z.array(z.object({ files: count, label: z.string() })),
  layout: viewSchema.shape.layout,
  name: viewSchema.shape.name,
  truncated: z.boolean(),
});

export const agentViewContextSchema = z.discriminatedUnion("surface", [
  z.strictObject({
    fileId: idSchema,
    selection: z.string().min(1).max(AGENT_SELECTION_MAX).optional(),
    surface: z.literal("file"),
  }),
  z.strictObject({
    fileIds: z.array(idSchema).max(WORKSPACE_SELECTION_MAX),
    kinds: kindsSchema.optional(),
    q: z.string().min(1).max(500).optional(),
    scope: fileScopeSchema,
    selected: z.number().int().nonnegative(),
    surface: z.literal("workspace"),
  }),
]);

export const IMPORT_STATUSES = ["held", "deleted", "new"] as const;
