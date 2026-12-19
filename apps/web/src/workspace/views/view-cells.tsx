import { KIND_LABELS } from "@repo/client/workspace-labels";
import type { ListedFile } from "@repo/client/workspace-queries";
import { shownTitle } from "@repo/contract/files/file-name";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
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
} from "@untitledui/icons";
import { formatCount } from "@repo/ui/lib/plural";

import { PropertyEditor } from "../properties/property-editor.tsx";
import { OptionChip, PropertyValue } from "../properties/property-value.tsx";
import { propertyOp } from "../properties/property-op.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";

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

export const fileTitle = (file: ListedFile) => shownTitle(file.card.title) || "Untitled";

/** A file's title as a row or a card leads with it: its kind's icon, and a press opens it. */
export const TitleCell = ({ file }: { file: ListedFile }) => {
  const commands = useWorkspaceCommands();
  const Icon = KIND_ICONS[file.fields.kind];

  return (
    <button
      type="button"
      className="flex min-w-0 items-center gap-2 text-left text-body hover:underline"
      onClick={() => {
        commands.openFile(file.id);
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
  defs,
  editable,
}: {
  file: ListedFile;
  on: ViewField;
  defs: readonly PropertyDef[];
  editable: boolean;
}) => {
  const commands = useWorkspaceCommands();

  if ("field" in on) {
    return on.field === "title" ? (
      <TitleCell file={file} />
    ) : (
      <span className="truncate text-body text-muted-foreground">
        {builtInText(file, on.field)}
      </span>
    );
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
        commands.setProperty(
          file.id,
          propertyOp(file.fields.properties, def?.name ?? on.property, next),
        );
      }}
    />
  );
};

export const hasValue = (file: ListedFile, on: ViewField) =>
  "field" in on || (heldValue(file, on.property) ?? null) !== null;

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
