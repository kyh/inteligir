import { fileKindOf } from "@repo/contract/files/file-kind";
import type { WorkspaceBlock } from "@repo/contract/workspace/workspace-nodes";
import type { WikiReach, WikiTarget } from "@repo/editor/headless/markdown/remark-wiki-import";

import type { FoundAsset, ImportPorts } from "../headless/codec/file-markdown.ts";
import type { LinkedFile } from "../headless/codec/read-blocks.ts";
import type { WritePorts, WrittenFile } from "../headless/codec/write-blocks.ts";

export const CODEC_NOW = 1_780_004_800_000;

const PRIME = 4_294_967_291;

const fakeSha = (path: string) => {
  let hex = "";

  for (let round = 1; hex.length < 64; round += 1) {
    let hash = round;

    for (const char of path) {
      hash = (hash * (31 + round) + (char.codePointAt(0) ?? 0)) % PRIME;
    }

    hex += hash.toString(16).padStart(8, "0");
  }

  return hex.slice(0, 64);
};

interface PretendWorkspace {
  readonly importPorts: () => ImportPorts;
  readonly writePorts: () => WritePorts;
  readonly titles: ReadonlyMap<string, string>;
}

export const pretendWorkspace = () => {
  const titles = new Map<string, string>();
  const paths = new Map<string, string>();

  const assetAt = (path: string) => {
    const kind = fileKindOf(path);

    if (kind === null || path.includes("://") || !/\.[A-Za-z0-9]+$/u.test(path)) {
      return null;
    }

    const sha = fakeSha(path);
    paths.set(sha, path);

    return {
      kind,
      name: path.slice(path.lastIndexOf("/") + 1),
      path,
      place: path,
      sha,
    } satisfies FoundAsset | null;
  };

  const wiki = (link: WikiTarget, embed: boolean) => {
    if (embed) {
      const asset = assetAt(link.target);

      if (asset !== null) {
        return { kind: "asset", url: asset.path } satisfies WikiReach;
      }
    }

    const fileId = `item-${fakeSha(link.target).slice(0, 12)}`;
    titles.set(fileId, link.target);

    return { fileId, kind: "file", title: link.target } satisfies WikiReach;
  };

  const file = (key: string) => {
    const title = titles.get(key);

    return (title === undefined ? null : { fileId: key, title }) satisfies LinkedFile | null;
  };

  return {
    writePorts: () => ({
      path: (asset: WrittenFile) => paths.get(asset.sha) ?? `assets/${asset.sha}`,
      target: (fileId: string) => titles.get(fileId) ?? null,
    }),
    importPorts: () => {
      let blocks = 0;

      return {
        asset: assetAt,
        file,
        newBlockId: () => {
          blocks += 1;

          return `b${String(blocks)}`;
        },
        now: CODEC_NOW,
        wiki,
      };
    },
    titles,
  } satisfies PretendWorkspace;
};

export const withoutId = (block: WorkspaceBlock) => {
  const { id: _id, ...content } = block;

  return content;
};
