import type { Root } from "mdast";
import type { TElement } from "platejs";

import { COVERS_DIR, kindHolds, kindProvenBy } from "@repo/contract/items/item-kind";
import type { ItemKind } from "@repo/contract/items/item-kind";
import type { BodyBlock } from "@repo/contract/workspace/derive-item";
import { importedFields } from "@repo/contract/workspace/item-makes";
import type { ImportedFields, WorkspaceItemFields } from "@repo/contract/workspace/workspace-item";
import type { WorkspaceBlock, WorkspaceSection } from "@repo/contract/workspace/workspace-nodes";
import { settledAlone } from "@repo/editor/headless/formulas/pill-nodes";
import type { WikiResolve } from "@repo/editor/headless/markdown/remark-wiki-import";

import { frontmatterEnd, frontmatterYaml } from "@repo/editor/headless/markdown/frontmatter";
import { headlessEditor, parseMarkdownSections } from "@repo/editor/headless/codec/markdown-doc";
import { lfOnly, readMdast } from "@repo/editor/headless/markdown/md-read";
import type { MarkdownRead } from "@repo/editor/headless/markdown/md-read";
import { yamlCodeBlock } from "@repo/editor/headless/markdown/md-rules";
import { stringProp } from "@repo/editor/headless/node-props";

import { factsOf, itemFields, readFrontmatter, unheldYaml } from "./item-fields.ts";
import { readBody, storedBlocks } from "./read-body.ts";
import type { BodyPorts } from "./read-body.ts";
import type { WorkspaceFile, LinkedItem } from "./read-blocks.ts";

export interface FoundFile extends WorkspaceFile {
  readonly place: string;
}

export interface ImportPorts {
  readonly wiki: WikiResolve;
  readonly item: (key: string) => LinkedItem | null;
  readonly file: (url: string) => FoundFile | null;
  readonly newBlockId: () => string;
  readonly now: number;
}

export interface ItemSource {
  readonly text: string;
  readonly name: string;
}

export interface ImportedItem {
  readonly fields: ImportedFields;
  readonly blocks: readonly BodyBlock[];
  readonly leftOut: number;
}

type ItemImport =
  | { readonly ok: true; readonly item: ImportedItem }
  | Extract<MarkdownRead, { ok: false }>;

const imageUrl = (block: TElement | undefined) =>
  block?.type === "img" ? (stringProp(block, "url") ?? null) : null;

const under = (dir: string, path: string) => path.startsWith(`${dir}/`);

interface KindClaim {
  readonly kind: ItemKind;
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
  const cover = firstUrl === null ? null : ports.file(firstUrl);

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
      const file = url === null ? null : ports.file(url);

      return file !== null && (kind === "file" || file.kind === kind);
    });

    const url = imageUrl(blocks[index]);
    const file = url === null ? null : ports.file(url);

    if (file !== null) {
      held.original = { name: file.name, sha: file.sha };
      blocks.splice(index, 1);

      return held;
    }
  }

  return held;
};

const placed = (blocks: readonly WorkspaceBlock[], section: WorkspaceSection) =>
  blocks.map((block) => ({ block, section }));

const fieldsWith = (fields: WorkspaceItemFields, held: HeldFiles) => {
  const claimed: WorkspaceItemFields = {
    ...fields,
    coverSha: held.cover ?? (fields.kind === "image" ? (held.original?.sha ?? null) : null),
    originalName: held.original?.name ?? null,
    originalSha: held.original?.sha ?? null,
  };

  return importedFields(kindHolds(claimed) ? claimed : { ...claimed, kind: "note" });
};

export const importItem = (source: ItemSource, ports: ImportPorts) => {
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
    links: { image: ports.file, item: ports.item },
    newBlockId: ports.newBlockId,
  };

  const noteBlocks = storedBlocks(note, reading);
  const pageBlocks = storedBlocks(article, reading);

  return {
    item: {
      blocks: [...placed(noteBlocks.blocks, "note"), ...placed(pageBlocks.blocks, "article")],
      fields: fieldsWith(itemFields(facts, source.name, ports.now), held),
      leftOut: noteBlocks.refused + pageBlocks.refused,
    },
    ok: true,
  } satisfies ItemImport;
};

const PAGE_PORTS = { image: () => null, item: () => null };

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
