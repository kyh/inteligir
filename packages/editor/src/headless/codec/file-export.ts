import type { TElement } from "platejs";

import {
  bytesFolderPath,
  COVERS_DIR,
  extensionsOfType,
  mediaTypeOfName,
} from "@repo/contract/files/file-kind";
import { fileNameFromTitle, fileNameFromUrl, UNTITLED } from "@repo/contract/files/file-name";
import { docStem, isOsLitterPath } from "@repo/contract/knowledge/doc-file";
import {
  dirnamePath,
  extnamePath,
  joinPath,
  relativePath,
} from "@repo/contract/knowledge/folder-path";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import type { WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import { collectFileShas } from "@repo/contract/workspace/workspace-nodes";
import type { WorkspaceSection } from "@repo/contract/workspace/workspace-nodes";
import { headlessEditor, serializeNote } from "@repo/editor/headless/codec/markdown-doc";
import { ARTICLE_SECTION_KEY } from "@repo/editor/headless/markdown/md-rules";

import { writeFrontmatter } from "./file-fields.ts";
import { mdLinkUrl } from "./link-extract.ts";
import { leaf } from "./slate-leaves.ts";
import { writeBlocks } from "./write-blocks.ts";
import type { WritePorts, WrittenFile } from "./write-blocks.ts";

export interface ExportFile {
  readonly id: string;
  readonly fields: WorkspaceFileFields;
  readonly blocks: readonly BodyBlock[];
  readonly folder: readonly string[];
}

export interface ExportPorts {
  readonly title: (fileId: string) => string | null;
  readonly typeOf: (sha: string) => string;
}

interface ExportedBytes {
  readonly sha: string;
  readonly path: string;
}

export interface ExportedFile {
  readonly path: string;
  readonly text: string;
  readonly files: readonly ExportedBytes[];
  readonly leftOut: number;
}

export const heldShas = ({
  blocks,
  fields,
}: {
  readonly blocks: readonly BodyBlock[];
  readonly fields: Pick<WorkspaceFileFields, "coverSha" | "originalSha">;
}) => {
  const shas = new Set<string>();

  for (const sha of [fields.coverSha, fields.originalSha]) {
    if (sha !== null) {
      shas.add(sha);
    }
  }

  for (const { block } of blocks) {
    collectFileShas(block, shas);
  }

  return [...shas] satisfies string[];
};

const BLOCK_FILE_NAMES = {
  file: "File",
  img: "Image",
  video: "Video",
} as const satisfies Record<WrittenFile["node"], string>;

const PLAIN_EXTENSION = /^\.[A-Za-z0-9]{1,10}$/u;

const bareType = (type: string) => (type.split(";")[0] ?? "").trim().toLowerCase() satisfies string;

const bytesName = (name: string, type: string) => {
  const written = extnamePath(name);
  const extension = PLAIN_EXTENSION.test(written) ? written : "";
  const stem = fileNameFromTitle(name.slice(0, name.length - extension.length)) ?? "File";
  const kept = bareType(type);
  const [typed] = extensionsOfType(kept);
  const named = `${stem}${extension}`;

  return (
    typed === undefined || mediaTypeOfName(named) === kept ? named : `${named}.${typed}`
  ) satisfies string;
};

const folderName = (name: string) => {
  const written = fileNameFromTitle(name) ?? "Folder";

  return (isOsLitterPath(written) ? `${written} (folder)` : written) satisfies string;
};

const fileName = (fields: WorkspaceFileFields) =>
  (fileNameFromTitle(fields.title) ??
    (fields.url === null ? UNTITLED : fileNameFromUrl(fields.url))) satisfies string;

const heldImage = (url: string) =>
  ({
    caption: [leaf("", {})],
    children: [leaf("", {})],
    type: "img",
    url,
  }) satisfies TElement;

interface WrittenBody {
  readonly markdown: string;
  readonly files: readonly ExportedBytes[];
}

const writeBody = (file: ExportFile, path: string, ports: ExportPorts) => {
  const { fields } = file;
  const files = new Map<string, string>();
  const from = dirnamePath(path);

  const named = (sha: string, at: string) => {
    files.set(at, sha);

    return mdLinkUrl(relativePath(from, at)) satisfies string;
  };

  const write: WritePorts = {
    path: (written) =>
      written.sha === ""
        ? ""
        : named(
            written.sha,
            bytesFolderPath(
              written.sha,
              bytesName(written.name ?? BLOCK_FILE_NAMES[written.node], ports.typeOf(written.sha)),
            ),
          ),
    target: ports.title,
  };

  const held: TElement[] = [];
  const { coverSha, originalSha } = fields;

  if (coverSha !== null && (coverSha !== originalSha || fields.kind !== "image")) {
    const cover = `${COVERS_DIR}/${bytesName(coverSha, ports.typeOf(coverSha))}`;
    held.push(heldImage(named(coverSha, cover)));
  }

  if (originalSha !== null) {
    const name = bytesName(fields.originalName ?? fileName(fields), ports.typeOf(originalSha));
    held.push(heldImage(named(originalSha, bytesFolderPath(originalSha, name))));
  }

  const of = (section: WorkspaceSection) =>
    writeBlocks(
      file.blocks.filter((body) => body.section === section).map((body) => body.block),
      write,
    ) satisfies TElement[];

  const note = [...held, ...of("note")];
  const article = of("article");

  const value: TElement[] =
    article.length > 0 ? [...note, { children: article, type: ARTICLE_SECTION_KEY }] : note;

  return {
    files: [...files].map(([at, sha]) => ({ path: at, sha })),
    markdown: value.length === 0 ? "" : `${serializeNote(headlessEditor(), value).trimEnd()}\n`,
  } satisfies WrittenBody;
};

export const exportWriter = (ports: ExportPorts) => {
  const taken = new Set<string>();

  const freePath = (folder: string, name: string) => {
    let path = joinPath(folder, `${name}.md`);

    for (let clash = 2; taken.has(path.toLowerCase()); clash += 1) {
      path = joinPath(folder, `${name} ${String(clash)}.md`);
    }

    taken.add(path.toLowerCase());

    return path satisfies string;
  };

  return ((file) => {
    const { fields } = file;
    const path = freePath(file.folder.map(folderName).join("/"), fileName(fields));

    const front = writeFrontmatter(
      file.id,
      fields,
      docStem(path) === fields.title ? null : fields.title,
    );

    const body = writeBody(file, path, ports);

    return {
      files: body.files,
      leftOut: front.leftOut,
      path,
      text: `---\n${front.yaml}\n---\n${body.markdown === "" ? "" : `\n${body.markdown}`}`,
    };
  }) satisfies (file: ExportFile) => ExportedFile;
};
