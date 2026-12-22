import { FILE_KINDS } from "@repo/contract/files/file-kind";
import type { BodyBlock, BodyDigest, FileCard } from "@repo/contract/workspace/derive-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { Automation } from "@repo/contract/workspace/automations";
import type { View } from "@repo/contract/workspace/views";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  bigint,
  boolean,
  check,
  customType,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  vector,
} from "drizzle-orm/pg-core";

import { user } from "./auth-schema.ts";

const JOB_KINDS = ["fill", "autofill", "blob-release", "file-text", "meaning"] as const;

export const fileKind = pgEnum("file_kind", FILE_KINDS);
export const jobKind = pgEnum("job_kind", JOB_KINDS);

const tsvector = customType<{ data: string; driverData: string }>({
  dataType: () => "tsvector",
});

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  fromDriver: (value) => new Uint8Array(value),
});

const ms = (name: string) => bigint(name, { mode: "number" });

const accountId = () =>
  text("account_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const workspaceState = pgTable.withRLS("workspace_state", {
  accountId: text("account_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  aiReading: boolean("ai_reading").default(true).notNull(),
  automations: jsonb("automations").$type<Automation[]>().default([]).notNull(),
  head: ms("head").default(0).notNull(),
  properties: jsonb("properties").$type<PropertyDef[]>().default([]).notNull(),
  // The seq of the last change to the workspace's views or property definitions.
  schemaSeq: ms("schema_seq").default(0).notNull(),
  views: jsonb("views").$type<View[]>().default([]).notNull(),
});

export const file = pgTable.withRLS(
  "file",
  {
    accountId: accountId(),
    aliasKeys: text("alias_keys").array().notNull(),
    aliases: jsonb("aliases").$type<WorkspaceFileFields["aliases"]>().notNull(),
    author: text("author"),
    card: jsonb("card").$type<FileCard>().notNull(),
    coverSha: text("cover_sha"),
    deletedAt: ms("deleted_at"),
    description: text("description"),
    parentId: text("parent_id"),
    id: text("id").notNull(),
    kind: fileKind("kind").notNull(),
    lang: text("lang"),
    originalName: text("original_name"),
    originalSha: text("original_sha"),
    ownerId: text("owner_id"),
    pinned: boolean("pinned").generatedAlwaysAs(sql`pinned_at is not null`),
    pinnedAt: ms("pinned_at"),
    properties: jsonb("properties").$type<WorkspaceFileFields["properties"]>().notNull(),
    published: text("published"),
    reading: jsonb("reading").$type<WorkspaceFileFields["reading"]>().notNull(),
    savedAt: ms("saved_at").notNull(),
    seq: ms("seq").notNull(),
    site: text("site"),
    title: text("title").notNull(),
    titleKey: text("title_key").notNull(),
    titleSort: text("title_sort").notNull(),
    updatedAt: ms("updated_at").notNull(),
    url: text("url"),
    urlKey: text("url_key"),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    uniqueIndex("file_one_url")
      .on(table.accountId, table.urlKey)
      .where(sql`${table.deletedAt} is null and ${table.urlKey} is not null`),
    index("file_live_saved")
      .on(
        table.accountId,
        table.pinned.desc().nullsFirst(),
        table.savedAt.desc().nullsFirst(),
        table.id,
      )
      .where(sql`${table.deletedAt} is null`),
    index("file_live_modified")
      .on(
        table.accountId,
        table.pinned.desc().nullsFirst(),
        table.updatedAt.desc().nullsFirst(),
        table.id,
      )
      .where(sql`${table.deletedAt} is null`),
    index("file_live_title")
      .on(
        table.accountId,
        table.pinned.desc().nullsFirst(),
        sql`${table.titleSort} collate "C"`,
        table.id,
      )
      .where(sql`${table.deletedAt} is null`),
    index("file_deleted")
      .on(table.accountId, table.deletedAt.desc().nullsFirst(), table.id)
      .where(sql`${table.deletedAt} is not null`),
    index("file_seq").on(table.accountId, table.seq),
    index("file_live_parent")
      .on(table.accountId, table.parentId)
      .where(sql`${table.deletedAt} is null`),
    index("file_owner")
      .on(table.accountId, table.ownerId)
      .where(sql`${table.ownerId} is not null`),
    index("file_live_title_key")
      .on(table.accountId, table.titleKey)
      .where(sql`${table.deletedAt} is null`),
    index("file_live_alias_keys")
      .using("gin", table.aliasKeys)
      .where(sql`${table.deletedAt} is null`),
  ],
);

const fileFk = (name: string, columns: [AnyPgColumn, AnyPgColumn]) =>
  foreignKey({ columns, foreignColumns: [file.accountId, file.id], name }).onDelete("cascade");

export const fileBody = pgTable.withRLS(
  "file_body",
  {
    accountId: text("account_id").notNull(),
    blocks: jsonb("blocks").$type<readonly BodyBlock[]>().notNull(),
    bytes: integer("bytes").notNull(),
    digest: jsonb("digest").$type<BodyDigest>().notNull(),
    // The body as one Yjs document (docs/adr/0013), from a device's first sync on; `blocks` is
    // what it reads as, for every reader on the server.
    doc: bytea("doc"),
    fileId: text("file_id").notNull(),
    version: integer("version").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.fileId] }),
    fileFk("file_body_file_fk", [table.accountId, table.fileId]),
  ],
);

// A body as it stood before a later write, kept at most once every ten minutes of editing.
export const fileVersion = pgTable.withRLS(
  "file_version",
  {
    accountId: text("account_id").notNull(),
    blocks: jsonb("blocks").$type<readonly BodyBlock[]>().notNull(),
    fileId: text("file_id").notNull(),
    savedAt: ms("saved_at").notNull(),
    words: integer("words").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.fileId, table.savedAt] }),
    fileFk("file_version_file_fk", [table.accountId, table.fileId]),
  ],
);

// A file or folder anyone with its link can read: `slug` is the link's secret.
export const publication = pgTable.withRLS(
  "publication",
  {
    accountId: text("account_id").notNull(),
    fileId: text("file_id").notNull(),
    publishedAt: ms("published_at").notNull(),
    slug: text("slug").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.fileId] }),
    uniqueIndex("publication_slug").on(table.slug),
    fileFk("publication_file_fk", [table.accountId, table.fileId]),
  ],
);

export const fileSearch = pgTable.withRLS(
  "file_search",
  {
    accountId: text("account_id").notNull(),
    fileId: text("file_id").notNull(),
    text: text("text").notNull(),
    vec: tsvector("vec").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.fileId] }),
    fileFk("file_search_file_fk", [table.accountId, table.fileId]),
    index("file_search_vec").using("gin", table.vec).with({ fastupdate: false }),
    index("file_search_text")
      .using("gin", sql`lower(${table.text}) gin_trgm_ops`)
      .with({ fastupdate: false }),
  ],
);

export const MEANING_DIMENSIONS = 512;

export const fileMeaning = pgTable.withRLS(
  "file_meaning",
  {
    accountId: text("account_id").notNull(),
    embedding: vector("embedding", { dimensions: MEANING_DIMENSIONS }).notNull(),
    fileId: text("file_id").notNull(),
    textSha: text("text_sha").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.fileId] }),
    fileFk("file_meaning_file_fk", [table.accountId, table.fileId]),
    index("file_meaning_embedding").using("hnsw", table.embedding.op("vector_cosine_ops")),
  ],
);

export const fileLink = pgTable.withRLS(
  "file_link",
  {
    accountId: text("account_id").notNull(),
    sourceId: text("source_id").notNull(),
    targetId: text("target_id"),
    targetKey: text("target_key"),
  },
  (table) => [
    uniqueIndex("file_link_once").on(
      table.accountId,
      table.sourceId,
      sql`coalesce(${table.targetId}, ${table.targetKey})`,
    ),
    fileFk("file_link_source_fk", [table.accountId, table.sourceId]),
    index("file_link_target").on(table.accountId, table.targetId),
    index("file_link_target_key").on(table.accountId, table.targetKey),
    check("file_link_target_one", sql`(${table.targetId} is null) <> (${table.targetKey} is null)`),
  ],
);

export const purgedFile = pgTable.withRLS(
  "purged_file",
  {
    accountId: accountId(),
    id: text("id").notNull(),
    seq: ms("seq").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    index("purged_file_seq").on(table.accountId, table.seq),
  ],
);

export const changeSet = pgTable.withRLS(
  "change_set",
  {
    accountId: accountId(),
    id: text("id").notNull(),
    sealedAt: ms("sealed_at"),
    threadId: text("thread_id").notNull(),
    turn: integer("turn").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    uniqueIndex("change_set_turn").on(table.accountId, table.threadId, table.turn),
    index("change_set_sealed").on(table.sealedAt),
  ],
);

const changeSetFk = (name: string, columns: [AnyPgColumn, AnyPgColumn]) =>
  foreignKey({ columns, foreignColumns: [changeSet.accountId, changeSet.id], name }).onDelete(
    "cascade",
  );

export const changeSetFile = pgTable.withRLS(
  "change_set_file",
  {
    accountId: text("account_id").notNull(),
    changeSetId: text("change_set_id").notNull(),
    inverse: jsonb("inverse"),
    fileId: text("file_id").notNull(),
    made: jsonb("made"),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.changeSetId, table.fileId] }),
    changeSetFk("change_set_file_change_set_fk", [table.accountId, table.changeSetId]),
    fileFk("change_set_file_file_fk", [table.accountId, table.fileId]),
    index("change_set_file_file").on(table.accountId, table.fileId),
    check("change_set_file_one_side", sql`(${table.made} is null) <> (${table.inverse} is null)`),
  ],
);

export const changeSetBody = pgTable.withRLS(
  "change_set_body",
  {
    accountId: text("account_id").notNull(),
    blocksBefore: jsonb("blocks_before").$type<readonly BodyBlock[]>().notNull(),
    changeSetId: text("change_set_id").notNull(),
    fileId: text("file_id").notNull(),
    versionAfter: integer("version_after").notNull(),
    versionBefore: integer("version_before").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.changeSetId, table.fileId] }),
    changeSetFk("change_set_body_change_set_fk", [table.accountId, table.changeSetId]),
    fileFk("change_set_body_file_fk", [table.accountId, table.fileId]),
    index("change_set_body_file").on(table.accountId, table.fileId),
  ],
);

export const changeSetState = pgTable.withRLS(
  "change_set_state",
  {
    accountId: text("account_id").notNull(),
    after: jsonb("after"),
    before: jsonb("before"),
    changeSetId: text("change_set_id").notNull(),
    key: text("key").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.changeSetId, table.key] }),
    changeSetFk("change_set_state_change_set_fk", [table.accountId, table.changeSetId]),
  ],
);

export const changeSetPurge = pgTable.withRLS(
  "change_set_purge",
  {
    accountId: text("account_id").notNull(),
    blocks: jsonb("blocks").$type<readonly BodyBlock[]>().notNull(),
    changeSetId: text("change_set_id").notNull(),
    fields: jsonb("fields").$type<WorkspaceFileFields>().notNull(),
    files: text("files").array().notNull(),
    fileId: text("file_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.changeSetId, table.fileId] }),
    changeSetFk("change_set_purge_change_set_fk", [table.accountId, table.changeSetId]),
  ],
);

export const opAnswer = pgTable.withRLS(
  "op_answer",
  {
    accountId: accountId(),
    answer: jsonb("answer").notNull(),
    at: ms("at").notNull(),
    opId: text("op_id").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.opId] }),
    index("op_answer_at").on(table.at),
  ],
);

export const blob = pgTable.withRLS(
  "blob",
  {
    accountId: accountId(),
    bytes: ms("bytes").notNull(),
    createdAt: ms("created_at").notNull(),
    mime: text("mime").notNull(),
    pathname: text("pathname").notNull().unique(),
    sha256: text("sha256").notNull(),
    touchedAt: ms("touched_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.sha256] }),
    check("file_sha256_hex", sql`${table.sha256} ~ '^[0-9a-f]{64}$'`),
  ],
);

const blobFk = (name: string, columns: [AnyPgColumn, AnyPgColumn]) =>
  foreignKey({ columns, foreignColumns: [blob.accountId, blob.sha256], name }).onDelete("cascade");

export const fileBlob = pgTable.withRLS(
  "file_blob",
  {
    accountId: text("account_id").notNull(),
    fileId: text("file_id").notNull(),
    sha256: text("sha256").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.fileId, table.sha256] }),
    fileFk("file_blob_file_fk", [table.accountId, table.fileId]),
    blobFk("file_blob_blob_fk", [table.accountId, table.sha256]),
    index("file_blob_sha").on(table.accountId, table.sha256),
  ],
);

export const changeSetBlob = pgTable.withRLS(
  "change_set_blob",
  {
    accountId: text("account_id").notNull(),
    changeSetId: text("change_set_id").notNull(),
    fileId: text("file_id").notNull(),
    sha256: text("sha256").notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.accountId, table.changeSetId, table.fileId, table.sha256],
    }),
    foreignKey({
      columns: [table.accountId, table.changeSetId, table.fileId],
      foreignColumns: [changeSetFile.accountId, changeSetFile.changeSetId, changeSetFile.fileId],
      name: "change_set_blob_entry_fk",
    }).onDelete("cascade"),
    blobFk("change_set_blob_blob_fk", [table.accountId, table.sha256]),
    index("change_set_blob_sha").on(table.accountId, table.sha256),
  ],
);

export const job = pgTable.withRLS(
  "job",
  {
    accountId: accountId(),
    attempts: integer("attempts").default(0).notNull(),
    createdAt: ms("created_at").notNull(),
    id: text("id").notNull(),
    kind: jobKind("kind").notNull(),
    payload: jsonb("payload").notNull(),
    runAt: ms("run_at").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.id] }),
    index("job_run_at").on(table.runAt),
  ],
);
