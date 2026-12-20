import type { TElement } from "platejs";

import { settledAlone } from "@repo/editor/headless/formulas/pill-nodes";
import { parseMarkdown } from "@repo/editor/headless/codec/markdown-doc";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { MarkdownRefusal } from "@repo/editor/headless/markdown/md-read";
import type { WikiResolve } from "@repo/editor/headless/markdown/remark-wiki-import";

import { nameDrafts } from "./name-blocks.ts";
import { readBlocks } from "./read-blocks.ts";
import type { ReadPorts } from "./read-blocks.ts";

export interface BodyPorts {
  readonly links: ReadPorts;
  readonly newBlockId: () => string;
  readonly wiki?: WikiResolve | undefined;
}

export type BodyRefusal = MarkdownRefusal | { readonly kind: "unstorable" };

export type BodyRead =
  | { readonly ok: true; readonly blocks: readonly WorkspaceBlock[] }
  | { readonly ok: false; readonly reason: BodyRefusal };

export const storedBlocks = (value: readonly TElement[], ports: BodyPorts) =>
  nameDrafts(readBlocks(value, ports.links), ports.newBlockId);

const blocksOf = (
  markdown: string,
  ports: BodyPorts,
  settled: (value: readonly TElement[]) => readonly TElement[],
) => {
  const read = parseMarkdown(markdown, undefined, { wiki: ports.wiki });

  if (!read.ok) {
    return read satisfies BodyRead;
  }

  const stored = storedBlocks(settled(read.value), ports);

  return (
    stored.refused > 0
      ? { ok: false, reason: { kind: "unstorable" } }
      : { blocks: stored.blocks, ok: true }
  ) satisfies BodyRead;
};

export const readBody = (markdown: string, ports: BodyPorts) =>
  blocksOf(markdown, ports, settledAlone);

export const readBodyPart = (markdown: string, ports: BodyPorts) =>
  blocksOf(markdown, ports, (value) => value);
