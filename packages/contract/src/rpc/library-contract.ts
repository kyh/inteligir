import { eventIterator } from "@orpc/contract";
import { z } from "zod";

import { isContainerKind, ITEM_KINDS } from "../items/item-kind.ts";
import { feedAddressSchema, feedRowSchema } from "../library/feeds.ts";
import { propertyOpSchema } from "../library/field-ops.ts";
import {
  importedFieldsSchema,
  libraryItemFieldsSchema,
  LIST_PROPERTIES_MAX,
  listSettingsSchema,
  propertyKeySchema,
  shaSchema,
} from "../library/library-item.ts";
import { ITEM_FIELD_CAPS } from "../items/item-field-caps.ts";
import { storableBlockSchema } from "../library/library-nodes.ts";
import { siteSchema } from "../library/listing-filter.ts";
import { listingSortSchema } from "../library/listing-sort.ts";
import { savedViewSchema, savedViewsSchema } from "../library/saved-views.ts";
import {
  routineInputSchema,
  routineRowSchema,
  routineRunSchema,
  timeZoneSchema,
} from "../library/routines.ts";

import {
  AgentBudgetError,
  AgentUnavailableError,
  BlobMismatchError,
  BlobMissingError,
  ConflictError,
  EditRefusedError,
  FeedRefusedError,
  NotFoundError,
  PayloadTooLargeError,
  QuotaError,
  signedBase,
} from "./v1-errors.ts";
import {
  agentViewContextSchema,
  bodyVersionSchema,
  bodyWriteSchema,
  BULK_ITEMS_MAX,
  count,
  cursorSchema,
  containerCountSchema,
  folderNameSchema,
  FOLDER_NAME_MAX,
  folderPathNames,
  isoDate,
  idSchema,
  IMPORT_STANDINGS,
  itemReadSchema,
  itemSummarySchema,
  kindsSchema,
  libraryMovedSchema,
  liveItemRowSchema,
  FILING_RULES_MAX,
  modelKeySchema,
  listedItemSchema,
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
  tagCountSchema,
  THREAD_STATUSES,
  threadRowSchema,
  threadStreamEventSchema,
  treeChildrenSchema,
  WRITE_OPS_MAX,
} from "../library/library-wire.ts";

const CREATED_KINDS = ["note", "folder", "list"] as const;

const FIELDS = libraryItemFieldsSchema.shape;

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
const ids = z.array(idSchema).min(1).max(BULK_ITEMS_MAX);

const landed = z.object({ item: liveItemRowSchema });
const openItemRow = liveItemRowSchema.extend({ bodyVersion: bodyVersionSchema });
const saved = z.object({ created: z.boolean(), item: liveItemRowSchema });

const ITEM_ID = "an item's id (a UUID), as list_items, search_library or a write's answer gave it";

const TAG_NAMES = `Tag names without the #, e.g. ["reading", "work/clients"]: each starts with a letter and holds letters, digits, _ or -, with / before a nested tag; matched ignoring case.`;

const TAG_FILTER =
  'Keeps items with this tag, or one nested under it ("work" also matches "work/clients"), ignoring case; written without the #. It includes #tags written in an item\'s text.';

const PARENT_FILTER =
  "Keeps items inside this folder, list or note, at any depth: its id (a UUID), as list_tags_and_folders, list_items or search_library gave it. Omit it for the whole library.";

const SITE_FILTER =
  'Keeps items saved from this site or its subdomains, as a bare host without www, e.g. "nytimes.com"; omit it for every site.';

const HIGHLIGHTED_FILTER =
  "true keeps only items with a highlight in their text; omit it for every item.";

const SAVED_AFTER =
  "Keeps items saved on or after this day, as an ISO date (YYYY-MM-DD, read in UTC), e.g. 2026-01-31; omit it for no lower bound.";

const SAVED_BEFORE =
  "Keeps items saved on or before this day, as an ISO date (YYYY-MM-DD, read in UTC), the whole day included; omit it for no upper bound.";

const KINDS_FILTER = `Item kinds to keep, one or more of ${ITEM_KINDS.filter((kind) => !isContainerKind(kind)).join(", ")}; omit for every kind. Folders and lists never appear here: list_tags_and_folders lists them.`;

const NEW_TITLE = (what: string) =>
  `Title for the new ${what}, up to ${String(ITEM_FIELD_CAPS.line)} characters.`;

const changedIds = z.array(idSchema);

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
        "The id (a UUID) of a folder, list or note to file under, as list_tags_and_folders, list_items or search_library gave it. A folder or list goes only in a folder.",
      ),
    }),
    z.strictObject({
      path: folderPathSchema.describe(
        `A folder path from the top of the library, folder names joined by /, e.g. "Reading/2026": each name 1 to ${String(FOLDER_NAME_MAX)} characters, matched to an existing folder ignoring case, and made when missing.`,
      ),
    }),
  ])
  .nullable();

const PARENT_TARGET =
  'Where to file it: {"id": ...} for a folder, list or note by its id, {"path": ...} for a folder path made when new, or null for the top of the library.';

const saveLinkInputSchema = z.strictObject({
  parent: parentTargetSchema
    .optional()
    .describe(`${PARENT_TARGET} Omit it to save at the top of the library.`),
  id: newIdSchema
    .optional()
    .describe(
      "Id for the new item, a UUIDv7 you mint; omit it to have one minted. Ignored when the address is already saved.",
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
  tags: FIELDS.tags
    .optional()
    .describe(`${TAG_NAMES} Up to ${String(ITEM_FIELD_CAPS.listEntries)}; omit for none.`),
  title: FIELDS.title
    .optional()
    .describe(
      `${NEW_TITLE("item")} Omit it to take the page's own title once it is read, and the address's name until then.`,
    ),
  url: FIELDS.url
    .unwrap()
    .describe(
      `The web address to save, starting http:// or https://, up to ${String(ITEM_FIELD_CAPS.url)} characters. An address the library already holds answers that item unchanged.`,
    ),
});

const deleteInputSchema = z.strictObject({
  ids: ids.describe(
    `Ids of the items to move to Deleted, 1 to ${String(BULK_ITEMS_MAX)}, each ${ITEM_ID}. Ids that match no item are answered under missing.`,
  ),
  opId,
});

export const organizedSchema = z.object({ items: z.array(itemSummarySchema) });

const propertyValueSchema = z.union([
  z.string().max(ITEM_FIELD_CAPS.line),
  z.number(),
  z.boolean(),
]);

const inboxMoveSchema = z.union([
  z.enum(["new", "done"]),
  z.strictObject({
    snoozeUntil: FIELDS.savedAt.describe(
      "When the item comes back to the inbox, as whole milliseconds since the Unix epoch.",
    ),
  }),
]);

const organizeInputSchema = z.strictObject({
  addTags: FIELDS.tags
    .optional()
    .describe(`Tags to add. ${TAG_NAMES} A tag the item already has is not added twice.`),
  inbox: inboxMoveSchema
    .optional()
    .describe(
      'Moves the items in the inbox: "done" takes them out, "new" puts them back, and {"snoozeUntil": ...} hides them until that time; omit it to leave them as they are.',
    ),
  parent: parentTargetSchema
    .optional()
    .describe(`${PARENT_TARGET} Omit it to leave the items where they are.`),
  ids: ids.describe(
    `Ids of the items to change, 1 to ${String(BULK_ITEMS_MAX)}, each ${ITEM_ID}. If any matches no item, nothing is changed.`,
  ),
  opId,
  pinned: z
    .boolean()
    .optional()
    .describe("true pins the items and false unpins them; omit it to leave them as they are."),
  properties: z
    .record(propertyKeySchema, propertyValueSchema.nullable())
    .optional()
    .describe(
      'Property values to set, by property name, e.g. {"Status": "Done", "Owner": "Ana"}: a select takes one of its option names, as list_items or read_item show the list\'s properties; null clears one. Properties not named stay as they are.',
    ),
  removeTags: FIELDS.tags
    .optional()
    .describe(
      `Tags to remove. ${TAG_NAMES} A #tag written in an item's text stays: only edit_item takes it out.`,
    ),
  title: FIELDS.title
    .min(1)
    .optional()
    .describe(
      `New title, 1 to ${String(ITEM_FIELD_CAPS.line)} characters, only when ids names exactly one item; omit it to keep the title.`,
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
      "true lists only items in Deleted, folders and lists among them, which restore_items brings back and purge_items deletes forever. Omit it for the live library.",
    ),
  highlighted: z.literal(true).optional().describe(HIGHLIGHTED_FILTER),
  inbox: z
    .boolean()
    .optional()
    .describe(
      "true lists only items waiting in the inbox: saves not yet marked done or snoozed. Omit it for every item.",
    ),
  parentId: idSchema.optional().describe(PARENT_FILTER),
  kinds: kindsSchema.optional().describe(KINDS_FILTER),
  limit,
  pinned: z
    .boolean()
    .optional()
    .describe("true lists only pinned items and false only unpinned ones; omit it for both."),
  responseFormat: responseFormat.describe(
    "concise (the default) answers each item's id, title, kind, tags, parent, pin, address and saved time; detailed adds a preview of its text and its site.",
  ),
  savedAfter: isoDate.optional().describe(SAVED_AFTER),
  savedBefore: isoDate.optional().describe(SAVED_BEFORE),
  site: siteSchema.optional().describe(SITE_FILTER),
  sort: listingSortSchema
    .default("saved")
    .describe(
      "saved (the default) lists newest saved first, modified most recently changed first, title A to Z; pinned items come first in every order.",
    ),
  tag: FIELDS.tags.element.optional().describe(TAG_FILTER),
});

export const readInputSchema = z.strictObject({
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
      "Position of the first block to answer, counted from 0 (the default, the start). To read on, pass the view.to of the previous answer; view.total is the item's count of blocks.",
    ),
  id: idSchema.describe(`The item to read: ${ITEM_ID}.`),
  responseFormat: responseFormat.describe(
    "concise (the default) or detailed, which adds the item's aliases and properties to its fields.",
  ),
});

export const searchInputSchema = z.strictObject({
  cursor,
  highlighted: z.literal(true).optional().describe(HIGHLIGHTED_FILTER),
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
  tag: FIELDS.tags.element.optional().describe(TAG_FILTER),
});

const RELATED_MAX = 20;

const itemsContract = {
  list: signedBase
    .input(listInputSchema)
    .output(z.object({ cursor: nextCursor, items: z.array(itemSummarySchema) })),

  read: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(readInputSchema)
    .output(itemReadSchema),

  get: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema }))
    .output(openItemRow.extend({ blocks: z.array(bodyBlockSchema) })),

  row: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema }))
    .output(openItemRow),

  related: signedBase
    .input(
      z.strictObject({
        id: idSchema.describe(`The item to find others like: ${ITEM_ID}.`),
        limit: z
          .number()
          .int()
          .min(1)
          .max(RELATED_MAX)
          .default(5)
          .describe(`Most items to answer, 1 to ${String(RELATED_MAX)}; defaults to 5.`),
      }),
    )
    .output(z.object({ items: z.array(listedItemSchema) })),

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
        kind: z.enum(CREATED_KINDS).default("note"),
        opId,
        parentId: idSchema.nullable(),
        savedAt: FIELDS.savedAt,
        tags: FIELDS.tags,
        title: FIELDS.title,
      }),
    )
    .output(landed),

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
          .describe(`${PARENT_TARGET} Omit it to make the note at the top of the library.`),
        markdown: z
          .string()
          .max(MARKDOWN_MAX)
          .describe(
            `The note's text as markdown, up to ${String(MARKDOWN_MAX)} characters, with the library's own blocks spelled as read_guide says; link another item as [Title](mention:id).`,
          ),
        opId,
        tags: FIELDS.tags
          .optional()
          .describe(`${TAG_NAMES} Up to ${String(ITEM_FIELD_CAPS.listEntries)}; omit for none.`),
        title: FIELDS.title
          .optional()
          .describe(`${NEW_TITLE("note")} Omit it and the note shows by its first line.`),
      }),
    )
    .output(landed),

  createFolder: signedBase
    .errors({
      [ConflictError.code]: ConflictError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(
      z.strictObject({
        kind: z
          .enum(["folder", "list"])
          .default("folder")
          .describe(
            "folder (the default) holds anything; list holds notes and saved things, grouped by a select property, and goes only in a folder or at the top.",
          ),
        list: listSettingsSchema
          .optional()
          .describe(
            `A new list's properties and the select it groups by, as set_list takes them; omit it for one select, Status (To do, In progress, Done), grouped by. Only with kind list.`,
          ),
        opId,
        parent: parentTargetSchema
          .optional()
          .describe(`${PARENT_TARGET} Omit it to make it at the top of the library.`),
        title: FIELDS.title.min(1).describe(NEW_TITLE("folder or list")),
      }),
    )
    .output(landed),

  createFile: signedBase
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
        savedAt: FIELDS.savedAt,
        sha: shaSchema,
        tags: FIELDS.tags,
        title: FIELDS.title.optional(),
      }),
    )
    .output(landed),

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
        tags: FIELDS.tags,
        title: FIELDS.title,
        url: FIELDS.url.unwrap(),
      }),
    )
    .output(saved),

  saveLink: signedBase
    .errors({
      [ConflictError.code]: ConflictError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
      [QuotaError.code]: QuotaError,
    })
    .input(saveLinkInputSchema)
    .output(saved),

  saveLinks: signedBase
    .errors({ [QuotaError.code]: QuotaError })
    .input(
      z.strictObject({
        links: z
          .array(saveLinkInputSchema.omit({ id: true, opId: true }))
          .min(1)
          .max(BULK_ITEMS_MAX)
          .describe(
            `The links to save, 1 to ${String(BULK_ITEMS_MAX)}, each as save_link takes one: url, and optionally title, tags, parent, note and savedAt (keep the date it was first saved when importing). An address already held is answered unchanged.`,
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
                  "Markdown to put in place of oldText; empty deletes the passage. Link another item as [Title](mention:id).",
                ),
              oldText: z
                .string()
                .describe(
                  "An exact passage of the note's markdown, as read_item answered it, that stands exactly once in the note as it is now; empty adds newText after the note.",
                ),
            }),
          )
          .min(1)
          .max(50)
          .describe(
            "The passages to replace, 1 to 50, applied in order, each to the note as the edits before it left it. If any is refused, none is applied.",
          ),
        id: idSchema.describe(`The item whose note to change: ${ITEM_ID}.`),
        opId,
      }),
    )
    .output(z.object({ seq: seqSchema })),

  setList: signedBase
    .errors({
      [ConflictError.code]: ConflictError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
    })
    .input(
      z.strictObject({
        id: idSchema.describe(`The list to change: ${ITEM_ID}.`),
        list: listSettingsSchema.describe(
          `The list's whole settings, replacing what it has: its properties, up to ${String(LIST_PROPERTIES_MAX)}, each {"name", "type"} with type text, url or select, a select also with "options" [{"name": ...}]; and groupBy, a select property's name to group the list by, or null. read_item answers the list's settings as they are now.`,
        ),
        opId,
        renames: z
          .array(z.strictObject({ from: propertyKeySchema, to: propertyKeySchema }))
          .max(LIST_PROPERTIES_MAX)
          .default([])
          .describe(
            'Properties renamed, each {"from": old name, "to": new name}, so the values the list\'s items hold move to the new name; omit it when none is renamed. A property left out of the settings keeps its values on the items, hidden.',
          ),
      }),
    )
    .output(landed),

  saveBody: signedBase
    .errors({ [BlobMissingError.code]: BlobMissingError, [NotFoundError.code]: NotFoundError })
    .input(
      z.strictObject({
        baseVersion: bodyVersionSchema,
        blocks: z.array(newBodyBlockSchema),
        id: idSchema,
      }),
    )
    .output(bodyWriteSchema),

  organize: signedBase
    .errors({
      [ConflictError.code]: ConflictError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
    })
    .input(
      organizeInputSchema.refine((input) => input.title === undefined || input.ids.length === 1, {
        error: "a title names one item",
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
        ids: ids.describe(
          `Ids of items in Deleted to bring back where they were, 1 to ${String(BULK_ITEMS_MAX)}, as list_items with deleted gave them.`,
        ),
        opId,
      }),
    )
    .output(z.object({ addressHeld: changedIds, missing: changedIds, restored: changedIds })),

  purge: signedBase
    .input(
      z.strictObject({
        ids: ids.describe(
          `Ids of items in Deleted to delete forever, 1 to ${String(BULK_ITEMS_MAX)}, as list_items with deleted gave them. An item not in Deleted is answered under missing and kept.`,
        ),
        opId,
      }),
    )
    .output(z.object({ missing: changedIds, purged: changedIds })),

  sweep: signedBase
    .input(sweptSchema.extend({ opId, verb: sweepVerbSchema }))
    .output(z.object({ items: count, refused: changedIds })),

  refresh: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(
      z.strictObject({
        id: idSchema.describe(`The saved page, picture or file to read again: ${ITEM_ID}.`),
        opId,
      }),
    )
    .output(landed),

  saveEdited: signedBase
    .errors({ [BlobMissingError.code]: BlobMissingError, [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema, opId, sha: FIELDS.editedSha }))
    .output(landed),
};

const listingContract = {
  page: signedBase.input(listingPageInputSchema).output(
    z.object({
      cursor: nextCursor,
      items: z.array(listedItemSchema),
      kindCounts: z.record(FIELDS.kind, count),
      total: count,
    }),
  ),

  scopes: signedBase.output(
    z.object({
      deleted: count,
      containers: z.array(containerCountSchema),
      inbox: count,
      tags: z.array(tagCountSchema),
      total: count,
      views: savedViewsSchema,
    }),
  ),

  children: signedBase
    .input(z.strictObject({ parentId: idSchema.nullable() }))
    .output(treeChildrenSchema),

  titles: signedBase.output(
    z.object({ targets: z.array(z.object({ id: idSchema, title: z.string() })) }),
  ),
};

export const FILING_TEXT_MAX = 6000;

const organizeContract = {
  outline: signedBase.output(
    z.object({
      containers: z.array(containerCountSchema),
      tags: z.array(tagCountSchema),
      views: savedViewsSchema,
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
    .output(z.object({ parentId: idSchema.nullable(), tags: z.array(z.string()) })),
};

export const importedItemSchema = z.discriminatedUnion("kind", [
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
          .max(BULK_ITEMS_MAX),
      }),
    )
    .output(
      z.object({
        notes: z.array(z.object({ id: idSchema, standing: z.enum(IMPORT_STANDINGS) })),
      }),
    ),

  named: signedBase
    .input(z.strictObject({ shas: z.array(shaSchema).min(1).max(BULK_ITEMS_MAX) }))
    .output(z.object({ named: z.array(shaSchema), originals: z.array(shaSchema) })),

  land: signedBase
    .errors({ [QuotaError.code]: QuotaError })
    .input(z.strictObject({ items: z.array(importedItemSchema).min(1).max(BULK_ITEMS_MAX), opId }))
    .output(z.object({ added: count, alreadySaved: count, unreadable: count })),
};

const uploadIdSchema = z.string().min(1).max(1000);

const filesContract = {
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

const threadAnswer = z.object({ status: z.enum(THREAD_STATUSES), threadId: idSchema });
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
    .output(threadAnswer),

  cancel: signedBase
    .errors({
      [AgentUnavailableError.code]: AgentUnavailableError,
      [NotFoundError.code]: NotFoundError,
    })
    .input(z.strictObject({ opId, threadId: idSchema }))
    .output(threadAnswer),

  list: signedBase
    .input(z.strictObject({ cursor, limit }))
    .output(z.object({ cursor: nextCursor, threads: z.array(threadRowSchema) })),

  events: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ threadId: idSchema }))
    .output(eventIterator(threadStreamEventSchema)),

  delete: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ opId, threadId: idSchema }))
    .output(z.object({ deleted: z.literal(true) })),

  status: signedBase.output(
    z.object({
      enabled: z.boolean(),
      turnsLeft: z.number().int().nonnegative(),
      resetsAt: z.number().int().nonnegative(),
    }),
  ),

  setEnabled: signedBase
    .errors({ [AgentUnavailableError.code]: AgentUnavailableError })
    .input(z.strictObject({ enabled: z.boolean(), opId }))
    .output(z.object({ enabled: z.boolean() })),

  rules: signedBase.output(z.object({ rules: z.string().nullable() })),

  modelKey: signedBase.output(z.object({ hint: z.string().nullable() })),

  setModelKey: signedBase
    .input(z.strictObject({ key: modelKeySchema.nullable(), opId }))
    .output(z.object({ hint: z.string().nullable() })),

  setRules: signedBase
    .input(
      z.strictObject({
        opId,
        rules: z
          .string()
          .max(FILING_RULES_MAX)
          .describe(
            `The whole filing rules, replacing what is there, in plain words up to ${String(FILING_RULES_MAX)} characters, e.g. "Recipes go in Cooking, tagged by cuisine."; empty clears them.`,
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

const tagNameInput = FIELDS.tags.element;

const tagsContract = {
  rename: signedBase
    .errors({ [PayloadTooLargeError.code]: PayloadTooLargeError })
    .input(
      z.strictObject({
        from: tagNameInput.describe(
          `The tag to rename, without the #, matched ignoring case; tags nested under it move with it ("work" takes "work/clients" along).`,
        ),
        opId,
        to: tagNameInput.describe(
          "Its new name, without the #. A tag already so named takes in every item of the old one, merging the two.",
        ),
      }),
    )
    .output(z.object({ items: count })),

  remove: signedBase
    .errors({ [PayloadTooLargeError.code]: PayloadTooLargeError })
    .input(
      z.strictObject({
        opId,
        tag: tagNameInput.describe(
          "The tag to take off every item, without the #, matched ignoring case. Tags nested under it stay.",
        ),
      }),
    )
    .output(z.object({ items: count })),
};

const routineIdSchema = idSchema.describe("The routine's id, as list_routines gave it.");

const routinesContract = {
  list: signedBase.output(z.object({ routines: z.array(routineRowSchema) })),

  remove: signedBase
    .input(z.strictObject({ id: routineIdSchema, opId }))
    .output(z.object({ removed: z.boolean() })),

  runs: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema }))
    .output(z.object({ runs: z.array(routineRunSchema) })),

  save: signedBase
    .errors({ [PayloadTooLargeError.code]: PayloadTooLargeError })
    .input(routineInputSchema.extend({ opId }))
    .output(routineRowSchema),

  setPaused: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(
      z.strictObject({
        id: routineIdSchema,
        opId,
        paused: z.boolean().describe("true pauses the routine, false resumes it."),
      }),
    )
    .output(routineRowSchema),

  run: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema, opId }))
    .output(routineRunSchema),
};

const viewsContract = {
  remove: signedBase
    .input(
      z.strictObject({
        id: idSchema.describe("The saved view's id, as list_tags_and_folders gave it."),
        opId,
      }),
    )
    .output(z.object({ seq: seqSchema })),

  save: signedBase
    .errors({ [PayloadTooLargeError.code]: PayloadTooLargeError })
    .input(
      z.strictObject({
        opId,
        view: savedViewSchema
          .extend({
            id: savedViewSchema.shape.id
              .optional()
              .describe(
                "The id of a saved view to replace, as list_tags_and_folders gave it; omit it to save a new one.",
              ),
          })
          .describe(
            `The view: its name; scope, one of {"kind": "all"}, {"kind": "inbox"}, {"kind": "tag", "tag": ...} or {"kind": "parent", "parentId": ...}; and optionally kinds, words to search for, and filter {"site", "savedWithin" (day, week, month or year), "highlighted": true}.`,
          ),
      }),
    )
    .output(z.object({ id: idSchema, seq: seqSchema })),
};

const feedsContract = {
  check: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema.describe("The feed's id, as list_feeds gave it.") }))
    .output(z.object({ asked: z.literal(true) })),

  follow: signedBase
    .errors({
      [FeedRefusedError.code]: FeedRefusedError,
      [NotFoundError.code]: NotFoundError,
    })
    .input(
      z.strictObject({
        address: feedAddressSchema.describe(
          "The web address to follow: a site or its feed (RSS, Atom or JSON Feed), a YouTube channel or playlist, or an Are.na channel.",
        ),
        opId,
        parentId: idSchema
          .nullable()
          .optional()
          .describe(
            "The id (a UUID) of a folder, list or note its new posts are filed under, as list_tags_and_folders gave it; omit or null for no folder.",
          ),
      }),
    )
    .output(z.object({ created: z.boolean(), feed: feedRowSchema })),

  file: signedBase
    .errors({ [NotFoundError.code]: NotFoundError })
    .input(z.strictObject({ id: idSchema, opId, parentId: idSchema.nullable() }))
    .output(z.object({ feed: feedRowSchema })),

  list: signedBase.output(z.object({ feeds: z.array(feedRowSchema) })),

  unfollow: signedBase
    .input(z.strictObject({ id: idSchema.describe("The feed's id, as list_feeds gave it."), opId }))
    .output(z.object({ removed: z.boolean() })),
};

export const libraryContract = {
  agent: agentContract,

  changes: signedBase
    .input(z.strictObject({ after: seqSchema.optional() }))
    .output(z.object({ head: seqSchema, moved: libraryMovedSchema.nullable() })),

  feeds: feedsContract,

  files: filesContract,

  guide: signedBase.output(z.object({ markdown: z.string() })),

  heads: signedBase.output(eventIterator(z.object({ head: seqSchema }))),

  imports: importsContract,
  items: itemsContract,
  listing: listingContract,
  organize: organizeContract,
  routines: routinesContract,

  search: signedBase
    .input(searchInputSchema)
    .output(z.object({ cursor: nextCursor, hits: z.array(searchHitSchema) })),

  tags: tagsContract,

  views: viewsContract,

  write: signedBase
    .errors({
      [ConflictError.code]: ConflictError,
      [NotFoundError.code]: NotFoundError,
      [PayloadTooLargeError.code]: PayloadTooLargeError,
    })
    .input(
      z.strictObject({
        itemId: idSchema,
        opId,
        ops: z.array(propertyOpSchema).min(1).max(WRITE_OPS_MAX),
      }),
    )
    .output(landed),
};
