import type { BlobKind } from "@repo/contract/files/file-kind";
import type { WikiResolve } from "@repo/editor/headless/markdown/remark-wiki-import";

import { viewFileAt } from "./file-view.ts";
import type { WorkspaceBlob, LinkedFile } from "./read-blocks.ts";

export interface WorkspaceLookup {
  readonly fileByTitle: (title: string) => string | null;
  readonly title: (fileId: string) => string | null;
  readonly fileKind: (sha: string) => BlobKind | null;
}

export interface WorkspaceLinks {
  readonly wiki: WikiResolve;
  readonly file: (key: string) => LinkedFile | null;
  readonly image: (url: string) => WorkspaceBlob | null;
}

export const workspaceLinks = (lookup: WorkspaceLookup) =>
  ({
    image: (url) => {
      const file = viewFileAt(url);
      const kind = file === null ? null : lookup.fileKind(file.sha);

      return file === null || kind === null
        ? null
        : { kind, name: file.name ?? file.sha, path: url, sha: file.sha };
    },
    file: (key) => {
      const title = lookup.title(key);

      return title === null ? null : { fileId: key, title };
    },
    wiki: (link, embed) => {
      const file = embed ? viewFileAt(link.target) : null;

      if (file !== null && lookup.fileKind(file.sha) !== null) {
        return { kind: "asset", url: link.target };
      }

      const fileId = link.target === "" ? null : lookup.fileByTitle(link.target);

      return fileId === null
        ? null
        : { fileId, kind: "file", title: lookup.title(fileId) ?? link.target };
    },
  }) satisfies WorkspaceLinks;
