import { z } from "zod";

import { fileNameFromUrl } from "../files/file-name.ts";
import { urlKey, urlSearchText } from "../files/file-url.ts";
import { clipSnippet } from "../text/clip-text.ts";
import { sameJson } from "./canonical-json.ts";
import { utf8ByteLength } from "../bytes.ts";
import type { WorkspaceFileFields } from "./workspace-file.ts";
import { collectFileShas } from "./workspace-nodes.ts";
import type {
  WorkspaceBlock,
  WorkspaceElement,
  WorkspaceNode,
  WorkspaceSection,
} from "./workspace-nodes.ts";

const PREVIEW_MAX = 140;
const SHOWN_LINE_MAX = 100;
const OUTLINE_MAX = 200;
const REMINDERS_MAX = 100;

export interface BodyBlock {
  readonly block: WorkspaceBlock;
  readonly section: WorkspaceSection;
}

export const sameBody = (a: readonly BodyBlock[], b: readonly BodyBlock[]) =>
  a.length === b.length &&
  a.every((one, at) => {
    const other = b[at];

    return other !== undefined && one.section === other.section && sameJson(one.block, other.block);
  });

type DerivedLink =
  | { readonly targetId: string; readonly targetKey: null }
  | { readonly targetId: null; readonly targetKey: string };

interface OutlineEntry {
  readonly blockId: string;
  readonly level: 1 | 2 | 3;
  readonly text: string;
}

/** A date in the body that reminds: `at` is its day and time on the wall clock where it shows. */
interface ReminderEntry {
  readonly blockId: string;
  readonly at: string;
  readonly text: string;
}

export interface FileCard {
  readonly title: string;
  readonly preview: string;
  readonly outline: readonly OutlineEntry[];
  readonly reminders?: readonly ReminderEntry[];
  readonly words: number;
}

export const fileCardSchema = z.object({
  outline: z.array(
    z.object({
      blockId: z.string(),
      level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      text: z.string(),
    }),
  ),
  preview: z.string(),
  title: z.string(),
  words: z.number().int().nonnegative(),
}) satisfies z.ZodType<FileCard>;

interface FileSearchText {
  readonly title: string;
  readonly headings: string;
  readonly meta: string;
  readonly body: string;
}

export interface BodyDigest {
  readonly lead: string;
  readonly preview: string;
  readonly outline: readonly OutlineEntry[];
  /** Absent from a digest stored before bodies kept their reminders. */
  readonly reminders?: readonly ReminderEntry[];
  readonly words: number;
  readonly headings: string;
  readonly files: readonly string[];
  readonly article: boolean;
}

export interface DerivedBody {
  readonly digest: BodyDigest;
  readonly links: readonly DerivedLink[];
  readonly text: string;
  readonly textBytes: number;
}

export interface DerivedFile {
  readonly urlKey: string | null;
  readonly card: FileCard;
  readonly search: Omit<FileSearchText, "body">;
}

export const titleKey = (title: string) => title.normalize("NFC").trim().toLowerCase();

const isText = (node: WorkspaceNode): node is Extract<WorkspaceNode, { text: string }> =>
  "text" in node;

const INLINE_TYPES = new Set<string>(["a", "date", "formulaPill", "inline_equation", "mention"]);

const isInline = (node: WorkspaceNode) => isText(node) || INLINE_TYPES.has(node.type);

const SILENT_TYPES = new Set<string>([
  "canvas_block",
  "chart_block",
  "hr",
  "html_block",
  "media_embed",
  "video",
]);

const standInText = (element: WorkspaceElement) => {
  if (SILENT_TYPES.has(element.type)) {
    return "";
  }

  switch (element.type) {
    case "mention": {
      return element.value;
    }

    case "date": {
      return element.date;
    }

    case "formulaPill": {
      return element.display;
    }

    case "inline_equation":
    case "equation": {
      return element.texExpression;
    }

    case "img": {
      return (element.caption ?? []).map((leaf) => leaf.text).join("");
    }

    case "file": {
      return element.name ?? "";
    }

    default: {
      return null;
    }
  }
};

const joinChildren = (
  children: readonly WorkspaceNode[],
  read: (node: WorkspaceNode) => string,
) => {
  const lines: string[] = [];
  let run: string | null = null;

  for (const child of children) {
    if (isInline(child)) {
      run = (run ?? "") + read(child);
      continue;
    }

    if (run !== null) {
      lines.push(run);
      run = null;
    }

    lines.push(read(child));
  }

  if (run !== null) {
    lines.push(run);
  }

  return lines.join("\n");
};

const ZWSP = /\u200B/gu;

const nodeText: (node: WorkspaceNode) => string = (node: WorkspaceNode) => {
  if (isText(node)) {
    return node.text.replaceAll(ZWSP, "");
  }

  const standIn = standInText(node);

  if (standIn !== null) {
    return standIn;
  }

  if (node.type === "tr") {
    return node.children.map(nodeText).join("\t");
  }

  const text = joinChildren(node.children, nodeText);

  return node.type === "tab_panel" ? `${node.label}\n${text}` : text;
};

const visitElements = (
  nodes: readonly WorkspaceNode[],
  visit: (node: WorkspaceElement) => void,
) => {
  for (const node of nodes) {
    if (!isText(node)) {
      visit(node);
      visitElements(node.children, visit);
    }
  }
};

const WORD = /\S+/gu;

const firstLine = (text: string) => text.trim().split("\n", 1)[0]?.trim() ?? "";

const leadOf = (headings: readonly string[], texts: readonly string[]) => {
  const heading = headings.find((text) => text.trim() !== "");
  const line = heading ?? texts.map(firstLine).find((text) => text !== "") ?? "";

  return clipSnippet(firstLine(line), SHOWN_LINE_MAX);
};

const metaOf = (fields: WorkspaceFileFields) =>
  [
    fields.url === null ? "" : urlSearchText(fields.url),
    fields.site,
    fields.author,
    fields.description,
  ]
    .filter((part): part is string => part !== null && part !== "")
    .join("\n");

const OUTLINE_LEVELS = new Map<string, OutlineEntry["level"]>([
  ["h1", 1],
  ["h2", 2],
  ["h3", 3],
]);

const HEADING_TYPES = new Set<string>(["h1", "h2", "h3", "h4", "h5", "h6"]);

const HEADINGS_MAX = 64 * 1024;

export const cardPreview = (blocks: readonly WorkspaceBlock[]) => {
  for (const block of blocks) {
    if (block.type === "p" && block.listStyleType === undefined) {
      const preview = clipSnippet(nodeText(block).trim(), PREVIEW_MAX);

      if (preview !== "") {
        return preview;
      }
    }
  }

  return "";
};

export const deriveBody = (blocks: readonly BodyBlock[]) => {
  const links: DerivedLink[] = [];
  const outline: OutlineEntry[] = [];
  const reminders: ReminderEntry[] = [];
  const headings: string[] = [];
  const texts: string[] = [];
  const files = new Set<string>();
  let words = 0;
  let article = false;

  for (const { block, section } of blocks) {
    if (section !== "note") {
      article = true;
    }

    collectFileShas(block, files);
    const text = nodeText(block);
    texts.push(text);
    words += text.match(WORD)?.length ?? 0;

    if (HEADING_TYPES.has(block.type)) {
      headings.push(text);
    }

    const level = OUTLINE_LEVELS.get(block.type);

    if (level !== undefined && outline.length < OUTLINE_MAX) {
      outline.push({ blockId: block.id, level, text: clipSnippet(text, SHOWN_LINE_MAX) });
    }

    visitElements([block], (node) => {
      switch (node.type) {
        case "mention": {
          links.push({ targetId: node.key, targetKey: null });
          break;
        }

        case "date": {
          if (node.remind !== undefined && reminders.length < REMINDERS_MAX) {
            reminders.push({
              at: `${node.date}T${node.remind}`,
              blockId: block.id,
              text: clipSnippet(text, SHOWN_LINE_MAX),
            });
          }

          break;
        }

        case "a": {
          const key = urlKey(node.url);

          if (key !== null) {
            links.push({ targetId: null, targetKey: key });
          }

          break;
        }

        default: {
          break;
        }
      }
    });
  }

  const text = texts.join("\n");

  return {
    digest: {
      article,
      files: [...files],
      headings: clipSnippet(headings.join("\n"), HEADINGS_MAX),
      lead: leadOf(headings, texts),
      outline,
      preview: cardPreview(blocks.map(({ block }) => block)),
      reminders,
      words,
    },
    links,
    text,
    textBytes: utf8ByteLength(text),
  } satisfies DerivedBody;
};

const unnamedTitle = (fields: WorkspaceFileFields, digest: BodyDigest) =>
  fields.url === null ? digest.lead : fileNameFromUrl(fields.url);

export const deriveFile = (fields: WorkspaceFileFields, digest: BodyDigest) => {
  const named = fields.title.trim();
  const title = named === "" ? unnamedTitle(fields, digest) : named;

  const base = {
    outline: [...digest.outline],
    preview: digest.preview,
    title,
    words: digest.words,
  };

  const reminders = digest.reminders ?? [];

  // most notes hold none, so their card carries no empty list
  const card = reminders.length > 0 ? { ...base, reminders: [...reminders] } : base;

  return {
    card,
    search: {
      headings: [digest.headings, ...fields.aliases].filter((line) => line !== "").join("\n"),
      meta: metaOf(fields),
      title,
    },
    urlKey: fields.url === null ? null : urlKey(fields.url),
  } satisfies DerivedFile;
};
