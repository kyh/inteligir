import { KIND_LABELS } from "@repo/client/workspace-labels";
import type { ListedFile } from "@repo/client/workspace-queries";
import { shownTitle } from "@repo/contract/files/file-name";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import { siteOf } from "@repo/contract/workspace/listing-filter";
import { defNamed, newDef } from "@repo/contract/workspace/properties";
import type { ViewField, ViewGroup } from "@repo/contract/workspace/views";
import type { FileKind } from "@repo/contract/files/file-kind";
import {
  File01 as FileIcon,
  File04 as NoteIcon,
  File06 as PdfIcon,
  Film01 as VideoIcon,
  Folder as FolderIcon,
  Globe01 as PageIcon,
  Image01 as ImageIcon,
  Link01 as LinkIcon,
  MusicNote01 as AudioIcon,
  Check as CheckIcon,
} from "@untitledui/icons";
import { formatCount } from "@repo/ui/lib/plural";
import { z } from "zod";

import { PropertyEditor } from "./properties/property-editor.tsx";
import { OptionChip, PropertyValue } from "./properties/property-value.tsx";
import { propertyOp } from "./properties/property-op.ts";
import { useViewHost } from "./view-host.tsx";
import type { ViewRows } from "./view-rows.ts";

const DAY = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

const KIND_ICONS = {
  audio: AudioIcon,
  file: FileIcon,
  folder: FolderIcon,
  html: PageIcon,
  image: ImageIcon,
  md: NoteIcon,
  pdf: PdfIcon,
  url: LinkIcon,
  video: VideoIcon,
} satisfies Record<FileKind, typeof FileIcon>;

const heldValue = (file: ListedFile, name: string) => {
  const key = Object.keys(file.fields.properties).find(
    (held) => held.toLowerCase() === name.toLowerCase(),
  );

  return key === undefined ? undefined : file.fields.properties[key];
};

const builtInText = (
  file: ListedFile,
  field: Exclude<Extract<ViewField, { field: string }>["field"], "title">,
) => {
  switch (field) {
    case "kind": {
      return KIND_LABELS[file.fields.kind];
    }

    case "site": {
      return siteOf(file.fields.url) ?? "";
    }

    case "saved": {
      return DAY.format(file.fields.savedAt);
    }

    case "edited": {
      return DAY.format(file.updatedAt);
    }

    default: {
      throw new Error(`unexpected ${String(field satisfies never)}`);
    }
  }
};

const computedValue = (rows: ViewRows, file: ListedFile, name: string) => {
  const held = rows.computed.get(file.id) ?? {};
  const key = Object.keys(held).find((each) => each.toLowerCase() === name.toLowerCase());

  return key === undefined ? null : (held[key] ?? null);
};

const NUMBER = new Intl.NumberFormat(undefined, { maximumFractionDigits: 4 });

const computedDate = z.object({ end: z.null(), start: z.string() });

const itemText = (item: JsonValue) => {
  const scalar = z.union([z.string(), z.number(), z.boolean()]).safeParse(item);

  return scalar.success ? String(scalar.data) : (computedDate.safeParse(item).data?.start ?? "");
};

/** A computed column's answer, read by its shape: a number, a tick, a date, a list or words. */
const ComputedValue = ({ value }: { value: JsonValue }) => {
  const number = z.number().safeParse(value);

  if (number.success) {
    return <span className="truncate text-body tabular-nums">{NUMBER.format(number.data)}</span>;
  }

  const checked = z.boolean().safeParse(value);

  if (checked.success) {
    return checked.data ? <CheckIcon aria-label="Yes" className="size-4" /> : null;
  }

  const date = computedDate.safeParse(value);

  if (date.success) {
    return <PropertyValue def={newDef("date", "date")} value={value} />;
  }

  const many = z.array(z.json()).safeParse(value);

  if (many.success) {
    return (
      <span className="flex min-w-0 flex-wrap gap-1">
        {many.data.map((each, index) => (
          <OptionChip key={index} name={itemText(each)} color={null} />
        ))}
      </span>
    );
  }

  return <span className="truncate text-body">{z.string().safeParse(value).data ?? ""}</span>;
};

export const fileTitle = (file: ListedFile) => shownTitle(file.card.title) || "Untitled";

/** A file's title as a row or a card leads with it: its kind's icon, and a press opens it. */
export const TitleCell = ({ file }: { file: ListedFile }) => {
  const host = useViewHost();
  const Icon = KIND_ICONS[file.fields.kind];

  return (
    <button
      type="button"
      className="flex min-w-0 items-center gap-2 text-left text-body hover:underline"
      onClick={() => {
        host.openFile(file.id);
      }}
    >
      <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{fileTitle(file)}</span>
    </button>
  );
};

/** One field of one file: a property edited as its type, a built-in read as words. */
export const FieldCell = ({
  file,
  on,
  rows,
  editable,
}: {
  file: ListedFile;
  on: ViewField;
  rows: ViewRows;
  editable: boolean;
}) => {
  const host = useViewHost();
  const { defs } = rows;

  if ("field" in on) {
    return on.field === "title" ? (
      <TitleCell file={file} />
    ) : (
      <span className="truncate text-body text-muted-foreground">
        {builtInText(file, on.field)}
      </span>
    );
  }

  if ("computed" in on) {
    return <ComputedValue value={computedValue(rows, file, on.computed)} />;
  }

  const def = defNamed(defs, on.property);
  const value = heldValue(file, on.property);

  if (!editable) {
    return <PropertyValue def={def} value={value} />;
  }

  return (
    <PropertyEditor
      def={def}
      label={on.property}
      value={value}
      onCommit={(next) => {
        host.setProperty(
          file.id,
          propertyOp(file.fields.properties, def?.name ?? on.property, next),
        );
      }}
    />
  );
};

export const hasValue = (file: ListedFile, on: ViewField, rows: ViewRows) => {
  if ("field" in on) {
    return true;
  }

  return "computed" in on
    ? computedValue(rows, file, on.computed) !== null
    : (heldValue(file, on.property) ?? null) !== null;
};

export const GroupLabel = ({ group }: { group: ViewGroup }) => (
  <span className="flex min-w-0 items-center gap-2">
    {group.key === null ? (
      <span className="truncate text-body text-muted-foreground">{group.label}</span>
    ) : (
      <OptionChip name={group.label} color={group.color} />
    )}
    <span className="text-caption text-muted-foreground tabular-nums">
      {formatCount(group.rows.length)}
    </span>
  </span>
);
