import { DEFAULT_ATTACHMENTS_FOLDER } from "../knowledge/asset-name.ts";
import { isDocPath, isDotEntryPath } from "../knowledge/doc-file.ts";
import { extnamePath } from "../knowledge/folder-path.ts";

export const FILE_KINDS = [
  "note",
  "link",
  "video",
  "audio",
  "image",
  "pdf",
  "file",
  "folder",
  "list",
] as const;

export type FileKind = (typeof FILE_KINDS)[number];

export const CONTAINER_KINDS = ["folder", "list"] as const satisfies readonly FileKind[];

export type ContainerKind = (typeof CONTAINER_KINDS)[number];

export const isContainerKind = (kind: FileKind): kind is ContainerKind =>
  CONTAINER_KINDS.some((container) => container === kind);

const PARENT_KINDS_OF: Readonly<Record<FileKind, readonly FileKind[]>> = {
  audio: ["folder", "list", "note"],
  file: ["folder", "list", "note"],
  folder: ["folder"],
  image: ["folder", "list", "note"],
  link: ["folder", "list", "note"],
  list: ["folder"],
  note: ["folder", "list", "note"],
  pdf: ["folder", "list", "note"],
  video: ["folder", "list", "note"],
};

export const canHoldKind = (parent: FileKind, child: FileKind) =>
  PARENT_KINDS_OF[child].includes(parent) satisfies boolean;

export const canHoldChildren = (kind: FileKind) =>
  FILE_KINDS.some((child) => canHoldKind(kind, child)) satisfies boolean;

export const isFileKind = (value: string): value is FileKind =>
  FILE_KINDS.some((kind) => kind === value);

export const URL_FILE_KINDS = ["link", "video", "audio"] as const satisfies readonly FileKind[];

export const isUrlKind = (kind: FileKind) => URL_FILE_KINDS.some((urlKind) => urlKind === kind);

export type BlobKind = "image" | "pdf" | "video" | "audio" | "file";

const KIND_PARTS = ["url", "file"] as const;

type KindPart = (typeof KIND_PARTS)[number];

type Holding = "proves" | "may" | "never";

const KIND_HOLDS: Readonly<Record<FileKind, Readonly<Record<KindPart, Holding>>>> = {
  audio: { file: "proves", url: "proves" },
  file: { file: "proves", url: "may" },
  folder: { file: "never", url: "never" },
  image: { file: "proves", url: "may" },
  link: { file: "never", url: "proves" },
  list: { file: "never", url: "never" },
  note: { file: "never", url: "may" },
  pdf: { file: "proves", url: "may" },
  video: { file: "proves", url: "proves" },
};

export const kindProvenBy = (kind: FileKind, part: KindPart) =>
  (KIND_HOLDS[kind][part] === "proves") satisfies boolean;

interface KindHeld {
  readonly kind: FileKind;
  readonly url: string | null;
  readonly originalSha: string | null;
  readonly list: object | null;
}

export const kindHolds = (fields: KindHeld) => {
  const holds = KIND_HOLDS[fields.kind];
  const held = { file: fields.originalSha !== null, url: fields.url !== null };
  const proofs = KIND_PARTS.filter((part) => holds[part] === "proves");

  return (KIND_PARTS.every((part) => !held[part] || holds[part] !== "never") &&
    (proofs.length === 0 || proofs.some((part) => held[part])) &&
    (fields.list !== null) === (fields.kind === "list")) satisfies boolean;
};

export const blobKindOfMime = (mime: string) => {
  const type = mime.toLowerCase();

  if (type === "application/pdf") {
    return "pdf" satisfies BlobKind;
  }

  for (const kind of ["image", "video", "audio"] as const) {
    if (type.startsWith(`${kind}/`)) {
      return kind satisfies BlobKind;
    }
  }

  return "file" satisfies BlobKind;
};

export const UNKNOWN_FILE_TYPE = "application/octet-stream";

const MEDIA_EXTENSIONS: readonly (readonly [type: string, ...extensions: string[]])[] = [
  ["application/json", "json"],
  ["application/pdf", "pdf"],
  ["audio/aac", "aac"],
  ["audio/flac", "flac"],
  ["audio/mp4", "m4a"],
  ["audio/mpeg", "mp3"],
  ["audio/ogg", "ogg", "oga", "opus"],
  ["audio/wav", "wav"],
  ["image/apng", "apng"],
  ["image/avif", "avif"],
  ["image/bmp", "bmp"],
  ["image/gif", "gif"],
  ["image/heic", "heic"],
  ["image/jpeg", "jpg", "jpeg"],
  ["image/png", "png"],
  ["image/svg+xml", "svg"],
  ["image/webp", "webp"],
  ["image/x-icon", "ico"],
  ["text/html", "html"],
  ["text/markdown", "md"],
  ["text/plain", "txt"],
  ["video/mp4", "mp4"],
  ["video/quicktime", "mov"],
  ["video/webm", "webm"],
  ["video/x-m4v", "m4v"],
];

const TYPE_OF_EXTENSION = new Map(
  MEDIA_EXTENSIONS.flatMap(([type, ...extensions]) =>
    extensions.map((extension) => [extension, type] as const),
  ),
);

export const mediaTypeOfName = (name: string) =>
  (TYPE_OF_EXTENSION.get(extnamePath(name).slice(1).toLowerCase()) ?? null) satisfies string | null;

export const extensionsOfType = (type: string) =>
  (MEDIA_EXTENSIONS.find(([known]) => known === type)?.slice(1) ?? []) satisfies readonly string[];

export const fileKindOf = (path: string) => {
  if (isDocPath(path) || isDotEntryPath(path)) {
    return null satisfies BlobKind | null;
  }

  const type = mediaTypeOfName(path);

  return (type === null ? "file" : blobKindOfMime(type)) satisfies BlobKind | null;
};

export const keptFileType = (handed: string) =>
  (handed === "" ? UNKNOWN_FILE_TYPE : handed) satisfies string;

export const COVERS_DIR = `${DEFAULT_ATTACHMENTS_FOLDER}/covers`;

const CONTENT_ADDRESS_HEX_CHARS = 16;

const BYTES_FOLDER_PATH = new RegExp(
  `^${DEFAULT_ATTACHMENTS_FOLDER}/[0-9a-f]{${String(CONTENT_ADDRESS_HEX_CHARS)}}/[^/]+$`,
  "u",
);

export const isBytesFolderPath = (path: string) => BYTES_FOLDER_PATH.test(path) satisfies boolean;

export const bytesFolderPath = (sha: string, name: string) =>
  `${DEFAULT_ATTACHMENTS_FOLDER}/${sha.slice(0, CONTENT_ADDRESS_HEX_CHARS)}/${name}` satisfies string;

export const WEB_URL_RULE = "Only web links (http or https) can be saved.";
