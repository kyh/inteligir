import type { FileKind } from "@repo/contract/files/file-kind";
import type { WorkspaceScope } from "@repo/contract/workspace-scope";

export const KIND_LABELS = {
  audio: "Audio",
  file: "File",
  folder: "Folder",
  html: "Web page",
  image: "Image",
  url: "Link",
  md: "Note",
  pdf: "PDF",
  video: "Video",
} satisfies Record<FileKind, string>;

export const KIND_CHIP_LABELS = {
  audio: "Audio",
  file: "Files",
  folder: "Folders",
  html: "Web pages",
  image: "Images",
  url: "Links",
  md: "Notes",
  pdf: "PDFs",
  video: "Videos",
} satisfies Record<FileKind, string>;

export const CHIP_ORDER: readonly FileKind[] = [
  "url",
  "html",
  "video",
  "audio",
  "image",
  "pdf",
  "file",
  "md",
];

export const scopeTitle = (
  scope: WorkspaceScope,
  containers: readonly { readonly id: string; readonly title: string }[],
  all: string,
) => {
  switch (scope.kind) {
    case "all": {
      return all;
    }

    case "parent": {
      return containers.find((held) => held.id === scope.parentId)?.title ?? "Folder";
    }

    case "deleted": {
      return "Deleted";
    }

    default: {
      throw new Error(`unexpected ${String(scope satisfies never)}`);
    }
  }
};

export const saveFolderOf = (scope: WorkspaceScope) =>
  scope.kind === "parent" ? scope.parentId : null;
