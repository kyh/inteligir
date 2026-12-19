import type { ListedFile } from "@repo/client/workspace-queries";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import { defNamed } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import type { View, ViewField, ViewGroup } from "@repo/contract/workspace/views";
import { cn } from "@repo/ui/lib/cn";
import { Plus as PlusIcon } from "@untitledui/icons";
import { useState } from "react";
import { z } from "zod";

import { propertyOp } from "../properties/property-op.ts";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { FieldCell, GroupLabel, TitleCell, hasValue } from "./view-cells.tsx";
import { fieldKey } from "./view-fields.ts";
import type { ViewRows } from "./view-rows.ts";
import { MoreButton, filesOf, useShown } from "./view-table.tsx";

const DRAGGED = "application/x-inteligir-file";

// The types a drop between columns can set: one value per file, or a few for a multi-select.
const DROPPABLE = new Set<PropertyDef["type"]>(["select", "status", "multi_select", "checkbox"]);

/** The value a file takes when it lands in a group: null takes the property off. */
const landingValue = (def: PropertyDef, group: ViewGroup) => {
  if (def.type === "checkbox") {
    return group.key === "true";
  }

  return group.key === null ? null : group.label;
};

const namesIn = (value: JsonValue | undefined) => z.array(z.string()).safeParse(value).data ?? [];

const movedValue = (
  def: PropertyDef,
  held: JsonValue | undefined,
  from: string | null,
  to: string | boolean | null,
) => {
  if (def.type !== "multi_select") {
    return to;
  }

  const kept = namesIn(held).filter((name) => name.toLowerCase() !== from?.toLowerCase());

  const added = z.string().safeParse(to);
  const next = added.success ? [...kept, added.data] : kept;

  return next.length === 0 ? null : next;
};

const heldOf = (file: ListedFile, name: string) =>
  Object.entries(file.fields.properties).find(
    ([key]) => key.toLowerCase() === name.toLowerCase(),
  )?.[1];

const BoardCard = ({
  file,
  rows,
  by,
  from,
  draggable,
}: {
  file: ListedFile;
  rows: ViewRows;
  by: ViewField;
  from: string | null;
  draggable: boolean;
}) => (
  // Dragging is the pointer's shortcut; the card's own editor for the board's property sets the
  // same value from the keyboard.
  // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
  <li
    draggable={draggable}
    onDragStart={(event) => {
      event.dataTransfer.setData(DRAGGED, JSON.stringify({ from, id: file.id }));
      event.dataTransfer.effectAllowed = "move";
    }}
    className={cn(
      "flex flex-col gap-1.5 rounded-xl border border-border bg-card p-2.5 shadow-xs",
      draggable && "cursor-grab active:cursor-grabbing",
    )}
    data-view-card={file.id}
  >
    <TitleCell file={file} />
    {rows.fields.flatMap((on) =>
      fieldKey(on) === fieldKey(by) || !hasValue(file, on)
        ? []
        : [
            <div key={fieldKey(on)} className="flex min-w-0 text-body">
              <FieldCell file={file} on={on} defs={rows.defs} editable={false} />
            </div>,
          ],
    )}
    <div className="-mx-1.5 text-body">
      <FieldCell file={file} on={by} defs={rows.defs} editable />
    </div>
  </li>
);

const dropped = z.object({ from: z.string().nullable(), id: z.string() });

const droppedIn = (event: { dataTransfer: DataTransfer }) => {
  try {
    return dropped.safeParse(JSON.parse(event.dataTransfer.getData(DRAGGED))).data ?? null;
  } catch {
    return null;
  }
};

/** Files in columns by one property; dragging a card between columns sets it. */
export const ViewBoard = ({ view, rows, by }: { view: View; rows: ViewRows; by: ViewField }) => {
  const commands = useWorkspaceCommands();
  const { more, shownOf } = useShown();
  const [over, setOver] = useState<string | null | undefined>();
  const held = "property" in by ? defNamed(rows.defs, by.property) : null;
  const def = held !== null && DROPPABLE.has(held.type) ? held : null;
  const folderId = view.source.kind === "folder" ? view.source.folderId : null;

  const drop = (group: ViewGroup, moved: z.infer<typeof dropped> | null) => {
    const file = moved === null ? undefined : rows.byId.get(moved.id);

    if (def === null || moved === null || file === undefined || moved.from === group.key) {
      return;
    }

    const next = movedValue(def, heldOf(file, def.name), moved.from, landingValue(def, group));

    commands.setProperty(file.id, propertyOp(file.fields.properties, def.name, next));
  };

  return (
    <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto p-4">
      {rows.groups.map((group) => {
        const files = filesOf(rows, group);
        const shown = shownOf(group.key);

        return (
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a drop target for the cards above; see BoardCard
          <section
            key={group.key ?? ""}
            aria-label={group.label}
            className={cn(
              "flex w-72 shrink-0 flex-col gap-2 rounded-2xl bg-muted/40 p-2",
              over === group.key && "ring-2 ring-fluid-accent/50",
            )}
            onDragOver={(event) => {
              if (def !== null && event.dataTransfer.types.includes(DRAGGED)) {
                event.preventDefault();
                setOver(group.key);
              }
            }}
            onDragLeave={() => {
              setOver(undefined);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setOver(undefined);
              drop(group, droppedIn(event));
            }}
          >
            <header className="flex h-7 items-center px-1">
              <GroupLabel group={group} />
            </header>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {files.slice(0, shown).map((file) => (
                <BoardCard
                  key={file.id}
                  file={file}
                  rows={rows}
                  by={by}
                  from={group.key}
                  draggable={def !== null}
                />
              ))}
            </ul>
            <MoreButton
              hidden={files.length - shown}
              onMore={() => {
                more(group.key);
              }}
            />
            {folderId === null || def === null ? null : (
              <button
                type="button"
                className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-body text-muted-foreground hover:bg-hover hover:text-foreground"
                onClick={() => {
                  const value = landingValue(def, group);

                  commands.newNoteIn(
                    folderId,
                    value === null ? null : propertyOp({}, def.name, value),
                  );
                }}
              >
                <PlusIcon className="size-3.5" />
                New
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
};
