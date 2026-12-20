import { fileKindOf, blobKindOfMime } from "../files/file-kind.ts";
import { cleanUrl, kindForUrl } from "../files/file-url.ts";
import { deriveBody, deriveFile } from "./derive-file.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";
import type { WorkspaceBlock } from "./workspace-nodes.ts";

interface Filing {
  readonly parentId: string | null;
  readonly savedAt: number;
}

export const blankFileFields = (savedAt: number) =>
  ({
    aliases: [],
    author: null,
    coverSha: null,
    deletedAt: null,
    description: null,
    parentId: null,
    kind: "md",
    lang: null,
    originalName: null,
    originalSha: null,
    ownerId: null,
    pinnedAt: null,
    properties: {},
    published: null,
    reading: { state: "none" },
    savedAt,
    site: null,
    title: "",
    url: null,
  }) satisfies WorkspaceFileFields;

const filedFields = (input: Filing) =>
  ({
    ...blankFileFields(input.savedAt),
    parentId: input.parentId,
  }) satisfies WorkspaceFileFields;

export const noteFields = (input: Filing & { readonly title: string }) =>
  ({
    ...filedFields(input),
    title: input.title,
  }) satisfies WorkspaceFileFields;

// A saved web page keeps the article read from it as an attachment of its own, not in its body
// (docs/adr/0011). Pages that became a picture, a recording or a video keep their text inside.
export const keepsArticleApart = (kind: WorkspaceFileFields["kind"]) => kind === "url";

const ARTICLE_TITLE = "Article";

export const articleFields = (input: { readonly ownerId: string; readonly savedAt: number }) =>
  ({
    ...noteFields({ parentId: null, savedAt: input.savedAt, title: ARTICLE_TITLE }),
    ownerId: input.ownerId,
  }) satisfies WorkspaceFileFields;

/** A saved page's article is the note it owns. */
export const isArticle = (fields: Pick<WorkspaceFileFields, "deletedAt" | "kind" | "ownerId">) =>
  fields.kind === "md" && fields.ownerId !== null && fields.deletedAt === null;

/**
 * A note's row as a device shows it before the workspace has the note: the workspace's own row,
 * with its sequence, replaces it once the note lands.
 */
export const madeNoteRow = (note: {
  readonly id: string;
  readonly parentId: string | null;
  readonly savedAt: number;
  readonly title: string;
  readonly blocks: readonly WorkspaceBlock[];
}) => {
  const fields = noteFields(note);
  const { digest } = deriveBody(note.blocks.map((block) => ({ block, section: "note" as const })));

  return {
    bodyVersion: 0,
    card: deriveFile(fields, digest).card,
    fields,
    id: note.id,
    seq: 0,
    updatedAt: note.savedAt,
  };
};

export const stubFields = (
  input: Filing & { readonly url: string; readonly title?: string | undefined },
) =>
  ({
    ...filedFields(input),
    kind: kindForUrl(input.url),
    reading: { at: null, state: "pending" },
    title: input.title ?? "",
    url: cleanUrl(input.url),
  }) satisfies WorkspaceFileFields;

type PageFacts = Pick<
  WorkspaceFileFields,
  "author" | "description" | "lang" | "published" | "site"
>;

export const pageFields = (
  input: Filing & {
    readonly url: string;
    readonly title: string;
    readonly coverSha: string | null;
    readonly facts: PageFacts;
  },
  readAt: number,
) =>
  ({
    ...filedFields(input),
    ...input.facts,
    coverSha: input.coverSha,
    kind: kindForUrl(input.url),
    reading: { at: readAt, state: "read" },
    title: input.title,
    url: cleanUrl(input.url),
  }) satisfies WorkspaceFileFields;

export const fileFields = (
  input: Filing & {
    readonly name: string;
    readonly sha: string;
    readonly mime: string;
    readonly title?: string | undefined;
  },
) => {
  const byType = blobKindOfMime(input.mime);
  const kind = byType === "file" ? (fileKindOf(input.name) ?? "file") : byType;
  const stem = input.name.replace(/\.[^.]+$/u, "");

  return {
    ...filedFields(input),
    coverSha: kind === "image" ? input.sha : null,
    kind,
    originalName: input.name,
    originalSha: input.sha,
    title: input.title ?? (stem === "" ? input.name : stem),
  } satisfies WorkspaceFileFields;
};

export const importedFields = ({
  deletedAt: _deletedAt,
  ownerId: _ownerId,
  parentId: _parentId,
  ...fields
}: WorkspaceFileFields) => fields;
