import { fileKindOf, blobKindOfMime } from "../files/file-kind.ts";
import { cleanUrl, kindForUrl } from "../files/file-url.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";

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
    list: null,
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
