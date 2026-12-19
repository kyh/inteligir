import {
  COVERS_DIR,
  blobKindOfMime,
  isBytesFolderPath,
  mediaTypeOfName,
  UNKNOWN_FILE_TYPE,
} from "@repo/contract/files/file-kind";
import type { BlobKind } from "@repo/contract/files/file-kind";
import { fileFields, importedFields } from "@repo/contract/workspace/file-makes";
import { idSchema } from "@repo/contract/workspace/workspace-wire";
import { DEFAULT_ATTACHMENTS_FOLDER } from "@repo/contract/knowledge/asset-name";
import {
  docStem,
  isDocPath,
  isDotEntryPath,
  isOsLitterPath,
} from "@repo/contract/knowledge/doc-file";
import {
  basenamePath,
  dirnamePath,
  extnamePath,
  normalizePath,
  relativePath,
} from "@repo/contract/knowledge/folder-path";
import { frontmatterYaml } from "@repo/editor/headless/markdown/frontmatter";
import { lfOnly } from "@repo/editor/headless/markdown/md-read";
import type { MarkdownRefusal } from "@repo/editor/headless/markdown/md-read";
import type { WikiReach, WikiTarget } from "@repo/editor/headless/markdown/remark-wiki-import";

import { factsOf, readFrontmatter, titleOf } from "./file-fields.ts";
import { importFile } from "./file-markdown.ts";
import type { FoundAsset, ImportedFile } from "./file-markdown.ts";
import { mdLinkTarget, mdLinkUrl } from "./link-extract.ts";
import { buildResolver } from "./link-resolve.ts";
import type { TargetResolver } from "./link-resolve.ts";
import type { LinkedFile } from "./read-blocks.ts";

type ImportPathKind = "doc" | "file" | "skipped";

// Workspace exports end each page's and folder's name with a 32-hex id: "Trip plan 1a2b….md".
const EXPORT_ID = / [\da-f]{32}(?=\.[^./]+$|$)/u;

export const withoutExportIds = (path: string) =>
  path
    .split("/")
    .map((name) => name.replace(EXPORT_ID, ""))
    .join("/");

const FILE_ONLY_EXTENSIONS = new Set([".canvas", ".base"]);

export const importPathKind = (raw: string) => {
  const path = normalizePath(raw);

  if (isOsLitterPath(path)) {
    return "skipped" as const;
  }

  if (isBytesFolderPath(path)) {
    return "file" as const;
  }

  if (path === "" || isDotEntryPath(path)) {
    return "skipped" as const;
  }

  return (isDocPath(path) ? "doc" : "file") satisfies ImportPathKind;
};

const isExportMark = (path: string) => path.startsWith(`${DEFAULT_ATTACHMENTS_FOLDER}/`);

const exportWrapper = (entries: readonly { readonly path: string }[]) => {
  const paths = entries.flatMap((entry) => (isOsLitterPath(entry.path) ? [] : [entry.path]));
  const first = paths.at(0) ?? "";
  const wrapper = first.slice(0, first.indexOf("/") + 1);

  return wrapper !== "" &&
    paths.every((path) => path.startsWith(wrapper)) &&
    paths.some((path) => isExportMark(path.slice(wrapper.length)))
    ? wrapper
    : null;
};

export const unwrapExport = <Entry extends { readonly path: string }>(
  entries: readonly Entry[],
) => {
  const wrapper = exportWrapper(entries);

  return wrapper === null
    ? entries
    : entries.map((entry) =>
        entry.path.startsWith(wrapper)
          ? { ...entry, path: entry.path.slice(wrapper.length) }
          : entry,
      );
};

export type ImportEntry =
  | { readonly kind: "doc"; readonly path: string; readonly text: string }
  | { readonly kind: "file"; readonly path: string; readonly sha: string };

export interface PlannedDoc {
  readonly path: string;
  readonly fileId: string;
  readonly title: string;
  readonly frontId: string | null;
  readonly aliases: readonly string[];
  readonly url: string | null;
}

interface PlannedAsset {
  readonly path: string;
  readonly sha: string;
  readonly kind: BlobKind;
}

export interface ImportPlan {
  readonly docs: readonly PlannedDoc[];
  readonly assets: readonly PlannedAsset[];
}

export interface PlanIds {
  readonly newFileId: (path: string) => string;
}

interface DocFront {
  readonly frontId: string | null;
  readonly title: string;
  readonly aliases: readonly string[];
  readonly url: string | null;
}

const docFront = (path: string, text: string) => {
  const facts = factsOf(readFrontmatter(frontmatterYaml(lfOnly(text))));

  return {
    aliases: facts.fields.aliases,
    frontId: facts.id,
    title: titleOf(facts, docStem(path)),
    url: facts.fields.url,
  } satisfies DocFront;
};

export const fileTypeOf = (path: string) => mediaTypeOfName(path) ?? UNKNOWN_FILE_TYPE;

export const planImport = (entries: readonly ImportEntry[], ids: PlanIds) => {
  const docs: PlannedDoc[] = [];
  const assets: PlannedAsset[] = [];
  const usedIds = new Set<string>();

  for (const entry of entries) {
    const path = normalizePath(entry.path);

    switch (entry.kind) {
      case "file": {
        assets.push({ kind: blobKindOfMime(fileTypeOf(path)), path, sha: entry.sha });
        break;
      }

      case "doc": {
        const front = docFront(path, entry.text);

        const own =
          front.frontId !== null && idSchema.safeParse(front.frontId).success
            ? front.frontId.toLowerCase()
            : null;

        const fileId = own !== null && !usedIds.has(own) ? own : ids.newFileId(path);
        usedIds.add(fileId);
        docs.push({
          aliases: front.aliases,
          frontId: front.frontId,
          fileId,
          path,
          title: front.title,
          url: front.url,
        });
        break;
      }

      default: {
        throw new Error(`unexpected ${String(entry satisfies never)}`);
      }
    }
  }

  return { docs, assets } satisfies ImportPlan;
};

export interface PlanReader {
  readonly resolver: TargetResolver;
  readonly docs: ReadonlyMap<string, PlannedDoc>;
  readonly byId: ReadonlyMap<string, PlannedDoc>;
  readonly assets: ReadonlyMap<string, PlannedAsset>;
}

const docsById = (docs: readonly PlannedDoc[]) => {
  const byId = new Map(docs.map((doc) => [doc.fileId, doc]));

  for (const doc of docs) {
    const frontId = doc.frontId?.toLowerCase();

    if (frontId !== undefined && !byId.has(frontId)) {
      byId.set(frontId, doc);
    }
  }

  return byId;
};

export const openPlan = (plan: ImportPlan) =>
  ({
    byId: docsById(plan.docs),
    docs: new Map(plan.docs.map((doc) => [doc.path, doc])),
    assets: new Map(plan.assets.map((asset) => [asset.path, asset])),
    resolver: buildResolver(
      [...plan.docs.map((doc) => doc.path), ...plan.assets.map((asset) => asset.path)],
      plan.docs.flatMap((doc) =>
        doc.aliases.map((alias) => [alias, doc.path] satisfies [string, string]),
      ),
    ),
  }) satisfies PlanReader;

export interface ReadPassPorts {
  readonly newBlockId: () => string;
  readonly now: number;
}

interface ImportedDoc {
  readonly doc: PlannedDoc;
  readonly file: ImportedFile;
}

type DocImport =
  | { readonly ok: true; readonly read: ImportedDoc }
  | { readonly ok: false; readonly path: string; readonly reason: MarkdownRefusal };

export const importPlannedDoc = (
  reader: PlanReader,
  doc: PlannedDoc,
  text: string,
  ports: ReadPassPorts,
) => {
  const { docs, assets } = reader;
  const fromDir = dirnamePath(doc.path);

  const assetAt = (path: string) => {
    const asset = assets.get(path);

    if (asset === undefined) {
      return null;
    }

    return {
      kind: asset.kind,
      name: basenamePath(path),
      path: relativePath(fromDir, path),
      place: path,
      sha: asset.sha,
    } satisfies FoundAsset | null;
  };

  const reachedAt = (path: string | null, embed: boolean) => {
    const target = path === null ? undefined : docs.get(path);

    if (target !== undefined) {
      return { fileId: target.fileId, kind: "file", title: target.title } satisfies WikiReach;
    }

    const asset = path === null || !embed ? null : assetAt(path);

    return (
      asset === null ? null : { kind: "asset", url: mdLinkUrl(asset.path) }
    ) satisfies WikiReach;
  };

  const wiki = (link: WikiTarget, embed: boolean) =>
    link.target === "" ? null : reachedAt(reader.resolver.resolveWiki(link.target), embed);

  const file = (key: string) => {
    const target = reader.byId.get(key) ?? reader.byId.get(key.toLowerCase());

    return (
      target === undefined ? null : { fileId: target.fileId, title: target.title }
    ) satisfies LinkedFile | null;
  };

  const asset = (url: string) => {
    const target = mdLinkTarget(url);

    const path =
      target === null ? null : reader.resolver.resolveMd(withoutExportIds(target), doc.path);

    return path === null ? null : assetAt(path);
  };

  const read = importFile(
    { name: docStem(doc.path), text },
    { asset, file, newBlockId: ports.newBlockId, now: ports.now, wiki },
  );

  return (
    read.ok
      ? { ok: true, read: { doc, file: read.file } }
      : { ok: false, path: doc.path, reason: read.reason }
  ) satisfies DocImport;
};

export interface ReadFiles {
  readonly attached: ReadonlySet<string>;
  readonly originals: ReadonlySet<string>;
}

const isCoverPath = (path: string) => path.startsWith(`${COVERS_DIR}/`);

const assetFileFields = (asset: PlannedAsset, now: number) =>
  importedFields(
    fileFields({
      parentId: null,
      mime: fileTypeOf(asset.path),
      name: basenamePath(asset.path),
      savedAt: now,
      sha: asset.sha,
    }),
  );

const assetFileFolder = (path: string) =>
  dirnamePath(isBytesFolderPath(path) ? dirnamePath(path) : path);

export const planAssetFiles = (plan: ImportPlan, read: ReadFiles, ids: PlanIds, now: number) => {
  const ownFile = (asset: PlannedAsset) =>
    !isCoverPath(asset.path) &&
    !read.originals.has(asset.sha) &&
    (!read.attached.has(asset.sha) ||
      FILE_ONLY_EXTENSIONS.has(extnamePath(asset.path).toLowerCase()));

  return plan.assets.filter(ownFile).map((asset) => ({
    fields: assetFileFields(asset, now),
    folderPath: assetFileFolder(asset.path),
    fileId: ids.newFileId(asset.path),
  }));
};
