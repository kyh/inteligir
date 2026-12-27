import { eventIterator } from "@orpc/contract";
import { z } from "zod";

import { FILE_KINDS } from "../files/file-kind.ts";
import { propertyOpSchema } from "../workspace/field-ops.ts";
import {
  importedFieldsSchema,
  workspaceFileFieldsSchema,
  propertyKeySchema,
  shaSchema,
} from "../workspace/workspace-file.ts";
import { FILE_FIELD_CAPS } from "../files/file-field-caps.ts";
import { storableBlockSchema } from "../workspace/workspace-nodes.ts";
import { siteSchema } from "../workspace/site.ts";
import { listingSortSchema } from "../workspace/listing-sort.ts";
import { viewSchema, viewSourceSchema, viewsSchema } from "../workspace/views.ts";
import { automationSaveSchema, automationsSchema } from "../workspace/automations.ts";
import { propertyDefSchema, propertyDefsSchema } from "../workspace/properties.ts";
import {
  routineInputSchema,
  routineRowSchema,
  routineRunSchema,
  timeZoneSchema,
} from "../workspace/routines.ts";

import {
  AgentBudgetError,
  AgentUnavailableError,
  BlobMismatchError,
  BlobMissingError,
  ConflictError,
  EditRefusedError,
  NotFoundError,
  PayloadTooLargeError,
  QuotaError,
  signedBase,
} from "./v1-errors.ts";
import {
  agentViewContextSchema,
  bodyVersionSchema,
  bodySyncInputSchema,
  bodySyncedSchema,
  BULK_FILES_MAX,
  count,
  cursorSchema,
  folderCountSchema,
  folderNameSchema,
  FOLDER_NAME_MAX,
  folderPathNames,
  isoDate,
  idSchema,
  IMPORT_STATUSES,
  fileReadSchema,
  textPageSchema,
  viewReadSchema,
  fileSummarySchema,
  kindsSchema,
  attachmentSchema,
  workspaceMovedSchema,
  liveNoticesSchema,
  liveFileRowSchema,
  FILING_RULES_MAX,
  listedFileSchema,
  LISTING_PAGE_MAX,
  listingPageInputSchema,
  MARKDOWN_MAX,
  MESSAGE_MAX,
  newIdSchema,
  opIdSchema,
  PAGE_MAX,
  newBodyBlockSchema,
  responseFormatSchema,
  searchHitSchema,
  seqSchema,
  sweptSchema,
  bodyBlockSchema,
  threadAnswerSchema,
  threadRowSchema,
  threadStreamEventSchema,
  treeChildrenSchema,
  WRITE_OPS_MAX,
} from "../workspace/workspace-wire.ts";

const CREATED_KINDS = ["md", "folder"] as const;

const FIELDS = workspaceFileFieldsSchema.shape;

const opId = opIdSchema
  .optional()
  .describe(
    "Optional idempotency key: a fresh UUID you mint for this one write. A retry with the same opId within 30 days answers the first write's result instead of writing again, so reuse one only to resend the same call; omit it for no replay protection.",
  );

const limit = z
  .number()
  .int()
  .min(1)
  .max(PAGE_MAX)
  .default(PAGE_MAX)
  .describe(
    `Most results on this page, 1 to ${String(PAGE_MAX)}; defaults to ${String(PAGE_MAX)}.`,
  );

const cursor = cursorSchema
  .default(0)
  .describe(
    "Where the page starts: 0 (the default) for the first page, then the cursor the previous answer gave. An answer whose cursor is null was the last page.",
  );

const nextCursor = cursorSchema.nullable();
const responseFormat = responseFormatSchema.default("concise");
const ids = z.array(idSchema).min(1).max(BULK_FILES_MAX);

const written = z.object({ file: liveFileRowSchema });
const openFileRow = liveFileRowSchema.extend({ bodyVersion: bodyVersionSchema });
const saved = z.object({ created: z.boolean(), file: liveFileRowSchema });

const FILE_ID = "a file's id (a UUID), as list_files, search_workspace or a write's answer gave it";

const PARENT_FILTER =
  "Keeps files inside this folder, at any depth: its id (a UUID), as list_folders, list_files or search_workspace gave it. Omit it for the whole workspace.";

const SITE_FILTER =
  'Keeps files saved from this site or its subdomains, as a bare host without www, e.g. "nytimes.com"; omit it for every site.';

const SAVED_AFTER =
  "Keeps files saved on or after this day, as an ISO date (YYYY-MM-DD, read in UTC), e.g. 2026-01-31; omit it for no lower bound.";

const SAVED_BEFORE =
  "Keeps files saved on or before this day, as an ISO date (YYYY-MM-DD, read in UTC), the whole day included; omit it for no upper bound.";

const KINDS_FILTER = `File kinds to keep, one or more of ${FILE_KINDS.filter((kind) => kind !== "folder").join(", ")}; omit for every kind. Folders never appear here: list_folders lists them.`;

const NEW_TITLE = (what: string) =>
  `Title for the new ${what}, up to ${String(FILE_FIELD_CAPS.line)} characters.`;

const changedIds = z.array(idSchema);

// A published file's link is ${origin}/p/${slug}; null while it isn't published.
const publishedSchema = z.object({ slug: z.string().nullable() });

const folderPathSchema = z
  .string()
  .max(1000)
  .refine(
    (path) => {
      const names = folderPathNames(path);

      return names.length > 0 && names.every((name) => folderNameSchema.validate(name));
    },
    { error: `names each folder in 1 to ${String(FOLDER_NAME_MAX)} characters` },
  );

const parentTargetSchema = z
  .union([
    z.strictObject({
      id: idSchema.describe(
        "The id (a UUID) of the folder to file under, as list_folders gave it. Only a folder holds files.",
      ),
    }),
    z.strictObject({
      path: folderPathSchema.describe(
        `A folder path from the top of the workspace, folder names joined by /, e.g. "Reading/2026": each name 1 to ${String(FOLDER_NAME_MAX)} characters, matched to an existing folder ignoring case, and made when missing.`,
      ),
    }),
  ])
  .nullable();

const PARENT_TARGET =
  'Where to file it: {"id": ...} for a folder by its id, {"path": ...} for a folder path made when new, or null for the top of the workspace.';

const saveLinkInputSchema = z.strictObject({
  parent: parentTargetSchema
    .optional()
    .describe(`${PARENT_TARGET} Omit it to save at the top of the workspace.`),
  id: newIdSchema
    .optional()
    .describe(
      "Id for the new file, a UUIDv7 you mint; omit it to have one minted. Ignored when the address is already saved.",
    ),
  note: z
    .string()
    .max(MARKDOWN_MAX)
    .optional()
    .describe(
      `A note to keep with the link, as markdown up to ${String(MARKDOWN_MAX)} characters, spelled as read_guide says; omitted or blank, the link has no note.`,
    ),
  opId,
  savedAt: FIELDS.savedAt
    .optional()
    .describe(
      "When the link was saved, as whole milliseconds since the Unix epoch (e.g. 1767225600000 for 2026-01-01); defaults to now.",
    ),
  title: FIELDS.title
    .optional()
    .describe(
      `${NEW_TITLE("file")} Omit it to take the page's own title once it is read, and the address's name until then.`,
    ),
  url: FIELDS.url
    .unwrap()
    .describe(
      `The web address to save, starting http:// or https://, up to ${String(FILE_FIELD_CAPS.url)} characters. An address the workspace already holds answers that file unchanged.`,
    ),
});

const deleteInputSchema = z.strictObject({
  ids: ids.describe(
    `Ids of the files to move to Deleted, 1 to ${String(BULK_FILES_MAX)}, each ${FILE_ID}. Ids that match no file are answered under missing.`,
  ),
  opId,
});

export const organizedSchema = z.object({ files: z.array(fileSummarySchema) });

const propertyValueSchema = z.union([
  z.string().max(FILE_FIELD_CAPS.line),
  z.number(),
  z.boolean(),
]);

const organizeInputSchema = z.strictObject({
  parent: parentTargetSchema
    .optional()
    .describe(`${PARENT_TARGET} Omit it to leave the files where they are.`),
  ids: ids.describe(
    `Ids of the files to change, 1 to ${String(BULK_FILES_MAX)}, each ${FILE_ID}. If any matches no file, nothing is changed.`,
  ),
  opId,
  pinned: z
    .boolean()
    .optional()
    .describe("true pins the files and false unpins them; omit it to leave them as they are."),
  properties: z
    .record(propertyKeySchema, propertyValueSchema.nullable())
    .optional()
    .describe(
      'Property values to set, by property name, e.g. {"Status": "Done", "Owner": "Ana"}: a select takes one of its option names, as list_files or read_file show them; null clears one. Properties not named stay as they are.',
    ),
  title: FIELDS.title
    .min(1)
    .optional()
    .describe(
      `New title, 1 to ${String(FILE_FIELD_CAPS.line)} characters, only when ids names exactly one file; omit it to keep the title.`,
    ),
});

export const sweepVerbSchema = z.discriminatedUnion("kind", [
  organizeInputSchema
    .omit({ ids: true, opId: true, properties: true, title: true })
    .extend({ kind: z.literal("organize") }),
  z.strictObject({ kind: z.enum(["delete", "restore", "purge"]) }),
]);

export const listInputSchema = z.strictObject({
  cursor,
  deleted: z
    .boolean()
    .optional()
    .describe(
      "true lists only files in Deleted, folders among them, which restore_files brings back and purge_files deletes forever. Omit it for the live workspace.",
    ),
  parentId: idSchema.optional().describe(PARENT_FILTER),
  kinds: kindsSchema.optional().describe(KINDS_FILTER),
  limit,
  pinned: z
    .boolean()
    .optional()
    .describe("true lists only pinned files and false only unpinned ones; omit it for both."),
  responseFormat: responseFormat.describe(
    "concise (the default) answers each file's id, title, kind, parent, pin, address and saved time; detailed adds a preview of its text and its site.",
  ),
  savedAfter: isoDate.optional().describe(SAVED_AFTER),
  savedBefore: isoDate.optional().describe(SAVED_BEFORE),
  site: siteSchema.optional().describe(SITE_FILTER),
  sort: listingSortSchema
    .default("saved")
    .describe(
      "saved (the default) lists newest saved first, modified most recently changed first, title A to Z; pinned files come first in every order.",
    ),
});

const textPage = {
  count: z
    .number()
    .int()
    .min(1)
    .max(500)
    .default(200)
    .describe(
      "Most blocks of text to answer, 1 to 500; defaults to 200. A page also stops at about 16,000 characters, so read on from the answer's view.to.",
    ),
  from: z
    .number()
    .int()
    .nonnegative()
    .default(0)
    .describe(
      "Position of the first block to answer, counted from 0 (the default, the start). To read on, pass the view.to of the previous answer; view.total is the file's count of blocks.",
    ),
};

export const readInputSchema = z.strictObject({
  ...textPage,
  id: idSchema.describe(`The file to read: ${FILE_ID}.`),
  responseFormat: responseFormat.describe(
    "concise (the default) or detailed, which adds the file's aliases and properties to its fields, and view.blockIds: the id of each block answered, in order, for a synced copy.",
  ),
});

export const readVersionInputSchema = z.strictObject({
  ...textPage,
  id: idSchema.describe(`The note: ${FILE_ID}.`),
  savedAt: FIELDS.savedAt.describe("The version to read, by its savedAt from list_versions."),
});

export const readViewInputSchema = z.strictObject({
  cursor,
  id: idSchema.describe("The view's id, as list_folders gave it."),
  limit,
  today: isoDate
    .optional()
    .describe(
      "The day the view's relative dates count from, as an ISO date (YYYY-MM-DD) in the person's time zone; omit it for today in UTC.",
    ),
});

export const searchInputSchema = z.strictObject({
  cursor,
  parentId: idSchema.optional().describe(PARENT_FILTER),
  kinds: kindsSchema.optional().describe(KINDS_FILTER),
  limit,
  query: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .describe(
      'Plain words to find in titles, notes and saved articles, 1 to 500 characters, e.g. "sourdough starter": matched by word stem, the last word also as a prefix, with no operators or quotes.',
    ),
  responseFormat: responseFormat.describe(
    "concise (the default) cuts each hit's snippet to 160 characters; detailed answers the whole matching passage.",
  ),
  savedAfter: isoDate.optional().describe(SAVED_AFTER),
  savedBefore: isoDate.optional().describe(SAVED_BEFORE),
  site: siteSchema.optional().describe(SITE_FILTER),
});

const RELATED_MAX = 20;

const existing = signedBase.errors({ [NotFoundError.code]: NotFoundError });

const quotaChange = signedBase.errors({
  [ConflictError.code]: ConflictError,
  [NotFoundError.code]: NotFoundError,
  [PayloadTooLargeError.code]: PayloadTooLargeError,
  [QuotaError.code]: QuotaError,
});

const fileChange = signedBase.errors({
  [ConflictError.code]: ConflictError,
  [NotFoundError.code]: NotFoundError,
  [PayloadTooLargeError.code]: PayloadTooLargeError,
});

const sizeLimited = signedBase.errors({ [PayloadTooLargeError.code]: PayloadTooLargeError });

const filesContract = {
  list: signedBase
    .input(listInputSchema)
    .output(z.object({ cursor: nextCursor, files: z.array(fileSummarySchema) })),

  read: existing.input(readInputSchema).output(fileReadSchema),

  get: existing
    .input(z.strictObject({ id: idSchema }))
    .output(openFileRow.extend({ blocks: z.array(bodyBlockSchema) })),

  row: existing.input(z.strictObject({ id: idSchema })).output(openFileRow),

  attachments: existing
    .input(z.strictObject({ id: idSchema }))
    .output(z.object({ files: z.array(attachmentSchema) })),

  versions: existing
    .input(z.strictObject({ id: idSchema.describe(`The note: ${FILE_ID}.`) }))
    .output(
      z.object({
        versions: z.array(
          z.object({
            savedAt: FIELDS.savedAt.describe("When the note read this way, as ms since 1970."),
            words: count,
          }),
        ),
      }),
    ),

  version: existing
    .input(readVersionInputSchema)
    .output(z.object({ savedAt: FIELDS.savedAt, view: textPageSchema })),

  restoreVersion: fileChange
    .input(
      z.strictObject({
        id: idSchema.describe(`The note: ${FILE_ID}.`),
        opId,
        savedAt: FIELDS.savedAt.describe(
          "The version to put back, by its savedAt from list_versions.",
        ),
      }),
    )
    .output(written),

  publication: signedBase
    .input(z.strictObject({ id: idSchema.describe(`The file or folder: ${FILE_ID}.`) }))
    .output(publishedSchema),

  publish: signedBase
    .input(z.strictObject({ id: idSchema.describe(`The file or folder: ${FILE_ID}.`), opId }))
    .output(publishedSchema),

  unpublish: signedBase
    .input(z.strictObject({ id: idSchema.describe(`The file or folder: ${FILE_ID}.`), opId }))
    .output(publishedSchema),

  related: signedBase
    .input(
      z.strictObject({
        id: idSchema.describe(`The file to find others like: ${FILE_ID}.`),
        limit: z
          .number()
          .int()
          .min(1)
          .max(RELATED_MAX)
          .default(5)
          .describe(`Most files to answer, 1 to ${String(RELATED_MAX)}; defaults to 5.`),
      }),
    )
    .output(z.object({ files: z.array(listedFileSchema) })),

  create: signedBase
    .errors({
      [BlobMissingError.code]: BlobMissingError,
      [ConflictError.code]: ConflictError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(
      z.strictObject({
        blocks: z.array(newBodyBlockSchema).max(WRITE_OPS_MAX),
        id: newIdSchema,
        kind: z.enum(CREATED_KINDS).default("md"),
        opId,
        ownerId: idSchema.optional(),
        parentId: idSchema.nullable(),
        savedAt: FIELDS.savedAt,
        title: FIELDS.title,
      }),
    )
    .output(written),

  createNote: signedBase
    .errors({
      [BlobMissingError.code]: BlobMissingError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(
      z.strictObject({
        parent: parentTargetSchema
          .optional()
          .describe(`${PARENT_TARGET} Omit it to make the note at the top of the workspace.`),
        markdown: z
          .string()
          .max(MARKDOWN_MAX)
          .describe(
            `The note's text as markdown, up to ${String(MARKDOWN_MAX)} characters, with the workspace's own blocks spelled as read_guide says; link another file as [Title](mention:id).`,
          ),
        opId,
        title: FIELDS.title
          .optional()
          .describe(`${NEW_TITLE("note")} Omit it and the note shows by its first line.`),
      }),
    )
    .output(written),

  createFolder: quotaChange
    .input(
      z.strictObject({
        opId,
        parent: parentTargetSchema
          .optional()
          .describe(`${PARENT_TARGET} Omit it to make it at the top of the workspace.`),
        title: FIELDS.title.min(1).describe(NEW_TITLE("folder")),
      }),
    )
    .output(written),

  upload: signedBase
    .errors({
      [BlobMissingError.code]: BlobMissingError,
      [ConflictError.code]: ConflictError,
      [QuotaError.code]: QuotaError,
    })
    .input(
      z.strictObject({
        parentId: idSchema.nullable(),
        id: newIdSchema,
        name: FIELDS.originalName.unwrap(),
        note: z.string().max(MARKDOWN_MAX).optional(),
        opId,
        ownerId: idSchema.optional(),
        savedAt: FIELDS.savedAt,
        sha: shaSchema,
        title: FIELDS.title.optional(),
      }),
    )
    .output(written),

  save: signedBase
    .errors({
      [BlobMissingError.code]: BlobMissingError,
      [ConflictError.code]: ConflictError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(
      z.strictObject({
        article: z.array(storableBlockSchema).max(WRITE_OPS_MAX),
        coverSha: shaSchema.nullable(),
        facts: z.strictObject({
          author: FIELDS.author,
          description: FIELDS.description,
          lang: FIELDS.lang,
          published: FIELDS.published,
          site: FIELDS.site,
        }),
        parentId: idSchema.nullable(),
        id: newIdSchema,
        note: z.string().max(MARKDOWN_MAX).optional(),
        opId,
        savedAt: FIELDS.savedAt,
        title: FIELDS.title,
        url: FIELDS.url.unwrap(),
      }),
    )
    .output(saved),

  saveLink: quotaChange.input(saveLinkInputSchema).output(saved),

  saveLinks: signedBase
    .errors({ [QuotaError.code]: QuotaError })
    .input(
      z.strictObject({
        links: z
          .array(saveLinkInputSchema.omit({ id: true, opId: true }))
          .min(1)
          .max(BULK_FILES_MAX)
          .describe(
            `The links to save, 1 to ${String(BULK_FILES_MAX)}, each as save_link takes one: url, and optionally title, parent, note and savedAt (keep the date it was first saved when importing). An address already held is answered unchanged.`,
          ),
        opId,
      }),
    )
    .output(
      z.object({
        refused: z.array(z.object({ reason: z.string(), url: z.string() })),
        saved: z.array(z.object({ created: z.boolean(), id: idSchema, url: z.string() })),
      }),
    ),

  edit: signedBase
    .errors({
      [EditRefusedError.code]: EditRefusedError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
    })
    .input(
      z.strictObject({
        edits: z
          .array(
            z.strictObject({
              newText: z
                .string()
                .describe(
                  "Markdown to put in place of oldText; empty deletes the passage. Link another file as [Title](mention:id).",
                ),
              oldText: z
                .string()
                .describe(
                  "An exact passage of the note's markdown, as read_file answered it, that stands exactly once in the note as it is now; empty adds newText after the note.",
                ),
            }),
          )
          .min(1)
          .max(50)
          .describe(
            "The passages to replace, 1 to 50, applied in order, each to the note as the edits before it left it. If any is refused, none is applied.",
          ),
        id: idSchema.describe(`The file whose note to change: ${FILE_ID}.`),
        opId,
      }),
    )
    .output(z.object({ seq: seqSchema })),

  syncBody: existing.input(bodySyncInputSchema).output(bodySyncedSchema),

  organize: fileChange
    .input(
      organizeInputSchema.refine((input) => input.title === undefined || input.ids.length === 1, {
        error: "a title names one file",
        path: ["title"],
      }),
    )
    .output(organizedSchema),

  delete: signedBase
    .input(deleteInputSchema)
    .output(z.object({ deleted: changedIds, missing: changedIds })),

  restore: signedBase
    .input(
      z.strictObject({
        except: z
          .array(idSchema)
          .max(LISTING_PAGE_MAX)
          .optional()
          .describe(
            "Ids of files to keep in Deleted even though a folder being restored holds them.",
          ),
        ids: ids.describe(
          `Ids of files in Deleted to bring back where they were, 1 to ${String(BULK_FILES_MAX)}, as list_files with deleted gave them.`,
        ),
        opId,
      }),
    )
    .output(z.object({ addressHeld: changedIds, missing: changedIds, restored: changedIds })),

  purge: signedBase
    .input(
      z.strictObject({
        except: z
          .array(idSchema)
          .max(LISTING_PAGE_MAX)
          .optional()
          .describe(
            "Ids of files to keep in Deleted even though a folder being deleted forever holds them.",
          ),
        ids: ids.describe(
          `Ids of files in Deleted to delete forever, 1 to ${String(BULK_FILES_MAX)}, as list_files with deleted gave them. A file not in Deleted is answered under missing and kept.`,
        ),
        opId,
      }),
    )
    .output(z.object({ missing: changedIds, purged: changedIds })),

  sweep: signedBase
    .input(sweptSchema.extend({ opId, verb: sweepVerbSchema }))
    .output(z.object({ files: count, refused: changedIds })),

  refresh: existing
    .input(
      z.strictObject({
        id: idSchema.describe(`The saved page, picture or file to read again: ${FILE_ID}.`),
        opId,
      }),
    )
    .output(written),

  duplicate: quotaChange
    .input(
      z.strictObject({
        id: idSchema.describe(`The note, file or folder to copy: ${FILE_ID}.`),
        newId: newIdSchema.optional().describe("The copy's id, when the device names it first."),
        opId,
        parent: parentTargetSchema
          .optional()
          .describe(`${PARENT_TARGET} Omit it to put the copy beside the original.`),
        title: FIELDS.title
          .optional()
          .describe("The copy's title. Omit it to keep the original's."),
      }),
    )
    .output(written),
};

const placeSchema = z.object({ id: idSchema, parentId: idSchema.nullable(), title: z.string() });

const listingContract = {
  page: signedBase.input(listingPageInputSchema).output(
    z.object({
      cursor: nextCursor,
      files: z.array(listedFileSchema),
      kindCounts: z.record(FIELDS.kind, count),
      total: count,
    }),
  ),

  scopes: signedBase.output(
    z.object({
      deleted: count,
      folders: z.array(folderCountSchema),
      total: count,
      views: viewsSchema,
    }),
  ),

  children: signedBase
    .input(z.strictObject({ parentId: idSchema.nullable() }))
    .output(treeChildrenSchema),

  reminders: signedBase.output(
    z.object({
      reminders: z.array(
        z.object({
          at: z
            .string()
            .describe(
              "The day and time it reminds, YYYY-MM-DDTHH:MM on the wall clock where it shows.",
            ),
          blockId: z.string(),
          fileId: idSchema,
          text: z.string().describe("The line the reminder sits in."),
          title: z.string(),
        }),
      ),
    }),
  ),

  titles: signedBase.output(
    z.object({
      // folders aren't link targets, but a breadcrumb walks up through them
      folders: z.array(placeSchema),
      targets: z.array(placeSchema),
    }),
  ),
};

export const FILING_TEXT_MAX = 6000;

const organizeContract = {
  outline: signedBase.output(
    z.object({
      folders: z.array(folderCountSchema),
      views: viewsSchema,
    }),
  ),

  suggest: signedBase
    .input(
      z.strictObject({
        kind: FIELDS.kind,
        text: z.string().max(FILING_TEXT_MAX),
        title: FIELDS.title,
        url: FIELDS.url,
      }),
    )
    .output(z.object({ parentId: idSchema.nullable() })),
};

export const importedFileSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    blocks: z.array(newBodyBlockSchema).max(WRITE_OPS_MAX),
    cover: FIELDS.url,
    fields: importedFieldsSchema,
    folder: folderPathSchema.nullable(),
    id: idSchema,
    kind: z.literal("new"),
  }),
  z.strictObject({ id: idSchema, kind: z.literal("restore") }),
]);

const importsContract = {
  settle: signedBase
    .input(
      z.strictObject({
        notes: z
          .array(z.strictObject({ id: idSchema, url: FIELDS.url }))
          .min(1)
          .max(BULK_FILES_MAX),
      }),
    )
    .output(
      z.object({
        notes: z.array(z.object({ id: idSchema, status: z.enum(IMPORT_STATUSES) })),
      }),
    ),

  named: signedBase
    .input(z.strictObject({ shas: z.array(shaSchema).min(1).max(BULK_FILES_MAX) }))
    .output(z.object({ named: z.array(shaSchema), originals: z.array(shaSchema) })),

  write: signedBase
    .errors({ [QuotaError.code]: QuotaError })
    .input(z.strictObject({ files: z.array(importedFileSchema).min(1).max(BULK_FILES_MAX), opId }))
    .output(z.object({ added: count, alreadySaved: count, unreadable: count })),
};

const uploadIdSchema = z.string().min(1).max(1000);

const blobsContract = {
  reserve: signedBase
    .errors({
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(
      z.strictObject({
        bytes: z.number().int().nonnegative(),
        mime: z.string().max(255),
        sha: shaSchema,
      }),
    )
    .output(
      z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("held") }),
        z.object({
          headers: z.record(z.string(), z.string()),
          kind: z.literal("upload"),
          uploadId: uploadIdSchema,
          url: z.string().min(1),
        }),
      ]),
    ),

  settle: signedBase
    .errors({
      [BlobMismatchError.code]: BlobMismatchError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(z.strictObject({ sha: shaSchema, uploadId: uploadIdSchema }))
    .output(z.object({ kind: z.enum(["held", "kept"]) })),
};

const turnNumber = z.number().int().positive();

const agentContract = {
  send: signedBase
    .errors({
      [AgentBudgetError.code]: AgentBudgetError,
      [AgentUnavailableError.code]: AgentUnavailableError,
      [NotFoundError.code]: NotFoundError,
    })
    .input(
      z.strictObject({
        opId,
        text: z.string().min(1).max(MESSAGE_MAX),
        threadId: idSchema.optional(),
        timeZone: timeZoneSchema.optional(),
        viewContext: agentViewContextSchema.optional(),
      }),
    )
    .output(threadAnswerSchema),

  cancel: signedBase
    .errors({
      [AgentUnavailableError.code]: AgentUnavailableError,
      [NotFoundError.code]: NotFoundError,
    })
    .input(z.strictObject({ threadId: idSchema }))
    .output(threadAnswerSchema),

  list: signedBase
    .input(z.strictObject({ cursor, limit }))
    .output(z.object({ cursor: nextCursor, threads: z.array(threadRowSchema) })),

  events: existing
    .input(z.strictObject({ threadId: idSchema }))
    .output(eventIterator(threadStreamEventSchema)),

  delete: existing
    .input(z.strictObject({ threadId: idSchema }))
    .output(z.object({ deleted: z.literal(true) })),

  status: signedBase.output(
    z.object({
      enabled: z.boolean(),
      turnsLeft: z.number().int().nonnegative(),
      resetsAt: z.number().int().nonnegative(),
    }),
  ),

  setEnabled: signedBase
    .input(
      z.strictObject({
        enabled: z.boolean().describe("true turns the agent on, false turns it off."),
        opId,
      }),
    )
    .output(z.object({ enabled: z.boolean() })),

  rules: signedBase.output(z.object({ rules: z.string().nullable() })),

  setRules: signedBase
    .input(
      z.strictObject({
        opId,
        rules: z
          .string()
          .max(FILING_RULES_MAX)
          .describe(
            `The whole filing rules, replacing what is there, in plain words up to ${String(FILING_RULES_MAX)} characters, e.g. "Recipes go in Cooking."; empty clears them.`,
          ),
      }),
    )
    .output(z.object({ rules: z.string() })),

  undoable: signedBase
    .input(z.strictObject({ threadId: idSchema }))
    .output(z.object({ turns: z.array(turnNumber) })),

  undo: signedBase
    .errors({
      [BlobMissingError.code]: BlobMissingError,
      [ConflictError.code]: ConflictError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
    })
    .input(
      z.union([
        z.strictObject({ threadId: idSchema, turn: turnNumber }),
        z.strictObject({ before: turnNumber.optional(), threadId: idSchema }),
      ]),
    )
    .output(
      z.object({
        kept: z.array(idSchema),
        next: turnNumber.nullable(),
        refused: z.array(idSchema),
        reverted: z.array(idSchema),
      }),
    ),
};

const routineIdSchema = idSchema.describe("The routine's id, as list_routines gave it.");

const routinesContract = {
  list: signedBase.output(z.object({ routines: z.array(routineRowSchema) })),

  remove: signedBase
    .input(z.strictObject({ id: routineIdSchema, opId }))
    .output(z.object({ removed: z.boolean() })),

  save: sizeLimited.input(routineInputSchema.extend({ opId })).output(routineRowSchema),

  setPaused: existing
    .input(
      z.strictObject({
        id: routineIdSchema,
        opId,
        paused: z.boolean().describe("true pauses the routine, false resumes it."),
      }),
    )
    .output(routineRowSchema),

  run: existing.input(z.strictObject({ id: routineIdSchema, opId })).output(routineRunSchema),
};

const PROPERTY_FORM = `A property: {"name", "type"} with type one of text, number (with "format": number, percent, dollar, euro, pound or yen), select or multi_select (with "options": [{"name", "color"}]), status (options also carry "group": todo, doing or done), date, checkbox, url, email, phone, files or relation (with "folderId": the folder its picker searches, or null for every file; its value is a list of file ids). Colors: gray, brown, orange, yellow, green, blue, purple, pink, red. A text, select or multi_select property can fill itself: "autofill": {"prompt": what to write, e.g. "A two-sentence summary" or "The topic", "folderId": only files in that folder, or null for every file}; each new or changed file without a value gets one written from its text (a select picks among its options).`;

const propertiesContract = {
  list: signedBase.output(z.object({ properties: propertyDefsSchema })),

  remove: signedBase
    .input(
      z.strictObject({
        name: propertyKeySchema.describe("The property's name, as list_properties gave it."),
        opId,
      }),
    )
    .output(z.object({ seq: seqSchema })),

  save: sizeLimited
    .errors({ [ConflictError.code]: ConflictError })
    .input(
      z.strictObject({
        name: propertyKeySchema.describe(
          "The name the property has now, or the new property's name. A different name in property renames it on every file.",
        ),
        opId,
        property: propertyDefSchema.describe(PROPERTY_FORM),
        renamedOptions: z
          .array(z.strictObject({ from: z.string(), to: z.string() }))
          .max(200)
          .optional()
          .describe("Options renamed in this change, so files holding the old name follow."),
      }),
    )
    .output(z.object({ seq: seqSchema })),
};

const AUTOMATION_FORM = `An automation: its name; folderId, the folder whose files it watches (null for files anywhere); when {"property", "is"}: it fires when that property gets a new value, or only when the new value is "is" (a list property fires when it holds "is"); set, the properties it then sets, [{"property", "value"}] (omit value to clear one); moveTo, a folder to move the file into, or null; and paused. It needs set or moveTo. What an automation writes never fires another automation.`;

const aiReadingContract = {
  status: signedBase.output(z.object({ enabled: z.boolean() })),

  setEnabled: signedBase
    .input(z.strictObject({ enabled: z.boolean(), opId }))
    .output(z.object({ enabled: z.boolean() })),
};

const automationsContract = {
  list: signedBase.output(z.object({ automations: automationsSchema })),

  remove: signedBase
    .input(
      z.strictObject({
        id: idSchema.describe("The automation's id, as list_automations gave it."),
        opId,
      }),
    )
    .output(z.object({ seq: seqSchema })),

  save: fileChange
    .input(
      z.strictObject({
        automation: automationSaveSchema.describe(AUTOMATION_FORM),
        opId,
      }),
    )
    .output(z.object({ id: idSchema, seq: seqSchema })),
};

const VIEW_FORM = `A view: its name; source {"kind": "folder", "folderId": ...} for a folder's tab, or {"kind": "all"} for a smart folder over every file; layout (table, board, list, gallery, calendar, timeline or chart); and optionally filter {"match": "all" or "any", "rules": [{"on", "op", "value"}]}, sorts [{"on", "direction": "asc" or "desc"}], groupBy, columns (what shows, in order; [] shows only titles, and null or left out shows every property its files hold), dateBy (the date property a calendar or timeline places files by) and chart {"kind": bar, line or donut, "value": {"kind": "count"} or {"kind": "sum" or "average", "property"}} (a chart's bars are its groups), and computed: columns worked out per row, each {"kind": "formula", "name", "formula"} or {"kind": "rollup", "name", "relation": a relation property, "property": a property of the related files, or null for their titles, "calc": show, count, count_values, unique, sum, average, median, min, max, earliest, latest or percent_checked}. A formula reads prop("Name") (properties, title, kind, site, saved, edited or another computed column) and calls functions such as if, ifs, and, or, not, empty, length, contains, concat, join, lower, upper, replace, format, toNumber, round, sum, min, max, now, today, dateAdd, dateSubtract, dateBetween, formatDate, at, first, last, unique and sort; x.f(a) is f(x, a). A field ("on", groupBy, a column) is {"property": name}, {"computed": name} or {"field": "title", "kind", "site" (a saved page's, e.g. "example.com"), "saved" or "edited"}. Ops: is, is_not, contains, not_contains, starts_with, ends_with, greater_than, less_than, before, after, on_or_before, on_or_after, is_empty, is_not_empty; a date's value is a day (YYYY-MM-DD) or today, tomorrow, yesterday, one_week_ago, one_week_from_now, one_month_ago, one_month_from_now, one_year_ago.`;

const viewsContract = {
  read: existing.input(readViewInputSchema).output(viewReadSchema),

  remove: signedBase
    .input(
      z.strictObject({
        id: idSchema.describe("The view's id, as list_folders gave it."),
        opId,
      }),
    )
    .output(z.object({ seq: seqSchema })),

  rows: signedBase.input(z.strictObject({ source: viewSourceSchema })).output(
    z.object({
      files: z.array(listedFileSchema),
      // The files the rows' relations point at, for their titles and rollups.
      related: z.array(listedFileSchema),
      truncated: z.boolean(),
    }),
  ),

  save: fileChange
    .input(
      z.strictObject({
        opId,
        view: viewSchema
          .extend({
            id: viewSchema.shape.id
              .optional()
              .describe(
                "The id of a view to replace, as list_folders gave it; omit it to save a new one.",
              ),
          })
          .describe(VIEW_FORM),
      }),
    )
    .output(z.object({ id: idSchema, seq: seqSchema })),
};

export const workspaceContract = {
  agent: agentContract,
  aiReading: aiReadingContract,
  automations: automationsContract,

  changes: signedBase
    .input(z.strictObject({ after: seqSchema.optional() }))
    .output(z.object({ head: seqSchema, moved: workspaceMovedSchema.nullable() })),

  blobs: blobsContract,

  guide: signedBase.output(z.object({ markdown: z.string() })),

  live: signedBase.output(liveNoticesSchema.nullable()),

  imports: importsContract,
  files: filesContract,
  listing: listingContract,
  organize: organizeContract,
  properties: propertiesContract,
  routines: routinesContract,

  search: signedBase
    .input(searchInputSchema)
    .output(z.object({ cursor: nextCursor, hits: z.array(searchHitSchema) })),

  views: viewsContract,

  write: fileChange
    .input(
      z.strictObject({
        fileId: idSchema,
        opId,
        ops: z.array(propertyOpSchema).min(1).max(WRITE_OPS_MAX),
      }),
    )
    .output(written),
};
