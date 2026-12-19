import type { Root } from "mdast";
import type { TElement } from "platejs";

import { COVERS_DIR, kindHolds, kindProvenBy } from "@repo/contract/files/file-kind";
import type { FileKind } from "@repo/contract/files/file-kind";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { importedFields } from "@repo/contract/workspace/file-makes";
import type { ImportedFields, WorkspaceFileFields } from "@repo/contract/workspace/workspace-file";
import type { WorkspaceBlock, WorkspaceSection } from "@repo/contract/workspace/workspace-nodes";
import { settledAlone } from "@repo/editor/headless/formulas/pill-nodes";
import type { WikiResolve } from "@repo/editor/headless/markdown/remark-wiki-import";

import { frontmatterEnd, frontmatterYaml } from "@repo/editor/headless/markdown/frontmatter";
import { headlessEditor, parseMarkdownSections } from "@repo/editor/headless/codec/markdown-doc";
import { lfOnly, readMdast } from "@repo/editor/headless/markdown/md-read";
import type { MarkdownRead } from "@repo/editor/headless/markdown/md-read";
import { yamlCodeBlock } from "@repo/editor/headless/markdown/md-rules";
import { stringProp } from "@repo/editor/headless/node-props";

import { factsOf, fileFields, readFrontmatter, unheldYaml } from "./file-fields.ts";
import { readBody, storedBlocks } from "./read-body.ts";
import type { BodyPorts } from "./read-body.ts";
import type { WorkspaceBlob, LinkedFile } from "./read-blocks.ts";

export interface FoundAsset extends WorkspaceBlob {
  readonly place: string;
}

export interface ImportPorts {
  readonly wiki: WikiResolve;
  readonly file: (key: string) => LinkedFile | null;
  readonly asset: (url: string) => FoundAsset | null;
  readonly newBlockId: () => string;
  readonly now: number;
}

export interface FileSource {
  readonly text: string;
  readonly name: string;
}

export interface ImportedFile {
  readonly fields: ImportedFields;
  readonly blocks: readonly BodyBlock[];
  readonly leftOut: number;
}

type FileImport =
  | { readonly ok: true; readonly file: ImportedFile }
  | Extract<MarkdownRead, { ok: false }>;

const imageUrl = (block: TElement | undefined) =>
  block?.type === "img" ? (stringProp(block, "url") ?? null) : null;

const under = (dir: string, path: string) => path.startsWith(`${dir}/`);

interface KindClaim {
  readonly kind: FileKind;
  readonly url: string | null;
}

const waitsOnFile = ({ kind, url }: KindClaim) =>
  kindProvenBy(kind, "file") && !(url !== null && kindProvenBy(kind, "url"));

interface HeldFiles {
  cover: string | null;
  original: { readonly sha: string; readonly name: string } | null;
}

const takeHeldFiles = (
  sections: { first: TElement[]; all: TElement[][] },
  claim: KindClaim,
  ports: ImportPorts,
) => {
  const { kind } = claim;
  const held: HeldFiles = { cover: null, original: null };
  const firstUrl = imageUrl(sections.first[0]);
  const cover = firstUrl === null ? null : ports.asset(firstUrl);

  if (cover?.kind === "image" && under(COVERS_DIR, cover.place)) {
    held.cover = cover.sha;
    sections.first.shift();
  }

  if (!waitsOnFile(claim)) {
    return held;
  }

  for (const blocks of sections.all) {
    const index = blocks.findIndex((block) => {
      const url = imageUrl(block);
      const asset = url === null ? null : ports.asset(url);

      return asset !== null && (kind === "file" || asset.kind === kind);
    });

    const url = imageUrl(blocks[index]);
    const asset = url === null ? null : ports.asset(url);

    if (asset !== null) {
      held.original = { name: asset.name, sha: asset.sha };
      blocks.splice(index, 1);

      return held;
    }
  }

  return held;
};

const placed = (blocks: readonly WorkspaceBlock[], section: WorkspaceSection) =>
  blocks.map((block) => ({ block, section }));

const fieldsWith = (fields: WorkspaceFileFields, held: HeldFiles) => {
  const claimed: WorkspaceFileFields = {
    ...fields,
    coverSha: held.cover ?? (fields.kind === "image" ? (held.original?.sha ?? null) : null),
    originalName: held.original?.name ?? null,
    originalSha: held.original?.sha ?? null,
  };

  return importedFields(kindHolds(claimed) ? claimed : { ...claimed, kind: "note" });
};

export const importFile = (source: FileSource, ports: ImportPorts) => {
  const text = lfOnly(source.text);
  const yaml = frontmatterYaml(text);
  const body = text.slice(frontmatterEnd(text) ?? 0);
  const read = parseMarkdownSections(body, headlessEditor(), { wiki: ports.wiki });

  if (!read.ok) {
    return read;
  }

  const front = readFrontmatter(yaml);
  const facts = factsOf(front);
  const settled = settledAlone([...read.sections.note, ...(read.sections.article ?? [])]);
  const note = settled.slice(0, read.sections.note.length);
  const article = settled.slice(read.sections.note.length);

  const held = takeHeldFiles(
    { all: [note, article], first: note.length > 0 ? note : article },
    facts.fields,
    ports,
  );

  const unheld = unheldYaml(front);

  if (unheld !== null) {
    note.unshift(yamlCodeBlock(unheld));
  }

  const reading: BodyPorts = {
    links: { image: ports.asset, file: ports.file },
    newBlockId: ports.newBlockId,
  };

  const noteBlocks = storedBlocks(note, reading);
  const pageBlocks = storedBlocks(article, reading);

  return {
    file: {
      blocks: [...placed(noteBlocks.blocks, "note"), ...placed(pageBlocks.blocks, "article")],
      fields: fieldsWith(fileFields(facts, source.name, ports.now), held),
      leftOut: noteBlocks.refused + pageBlocks.refused,
    },
    ok: true,
  } satisfies FileImport;
};

const PAGE_PORTS = { image: () => null, file: () => null };

export interface ArticleBlocks {
  readonly blocks: readonly WorkspaceBlock[];
  readonly refused: number;
}

export const articleBlocks = (tree: Root, newBlockId: () => string) => {
  const read = readMdast(headlessEditor(), tree);

  return read.ok ? storedBlocks(read.value, { links: PAGE_PORTS, newBlockId }) : null;
};

export const webNoteBlocks = (markdown: string, newBlockId: () => string) => {
  const read = readBody(markdown, { links: PAGE_PORTS, newBlockId });

  return read.ok ? read.blocks : null;
};
