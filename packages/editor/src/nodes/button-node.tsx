import { useState } from "react";
import { PlateElement, useReadOnly } from "platejs/react";
import type { PlateElementProps } from "platejs/react";
import { Settings01 as SettingsIcon } from "@untitledui/icons";
import { useStore } from "zustand";

import { shownTitle } from "@repo/contract/files/file-name";
import { Button, buttonVariants } from "@repo/ui/components/button";
import { ComboboxSelect } from "@repo/ui/components/combobox";
import { Input } from "@repo/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { ToggleChip, ToggleGroup } from "@repo/ui/components/toggle-group";

import { buttonActionOf, buttonProps, pressButton } from "@repo/editor/button-actions";
import type { ButtonAction } from "@repo/editor/button-actions";
import { stringProp } from "@repo/editor/headless/node-props";
import { workspaceTitles } from "@repo/editor/host-io";
import type { LinkTarget } from "@repo/editor/host-io";
import { useEditPopover } from "./edit-popover.ts";

const KINDS = [
  { kind: "none", label: "Nothing" },
  { kind: "insert", label: "Add blocks" },
  { kind: "note", label: "New note" },
] as const;

type Kind = (typeof KINDS)[number]["kind"];

const NO_TEMPLATE = "";

const optionsOf = (places: readonly LinkTarget[]) =>
  places.map(({ id, title }) => ({ label: shownTitle(title), value: id }));

const isKind = (value: string): value is Kind => KINDS.some(({ kind }) => kind === value);

interface SetupProps {
  readonly label: string;
  readonly action: ButtonAction;
  readonly onLabel: (label: string) => void;
  readonly onAction: (action: ButtonAction) => void;
}

const ButtonSetup = ({ label, action, onLabel, onAction }: SetupProps) => {
  const titles = useStore(workspaceTitles);
  const [draft, setDraft] = useState(label);
  const notes = optionsOf(titles?.targets ?? []);
  const folders = optionsOf(titles?.folders ?? []);

  const commitLabel = () => {
    const next = draft.trim();

    if (next === "") {
      setDraft(label);
    } else if (next !== label) {
      onLabel(next);
    }
  };

  const choose = (kind: Kind) => {
    if (kind === "none") {
      onAction({ kind: "none" });
    } else if (kind === "insert") {
      onAction({ fileId: notes[0]?.value ?? "", kind: "insert" });
    } else {
      onAction({ folderId: folders[0]?.value ?? "", fromId: null, kind: "note" });
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-caption text-muted-foreground">
        Label
        <Input
          value={draft}
          maxLength={80}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          onBlur={commitLabel}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              commitLabel();
            }
          }}
        />
      </label>
      <div className="flex flex-col gap-1 text-caption text-muted-foreground">
        When pressed
        <ToggleGroup
          value={[action.kind]}
          onValueChange={(next) => {
            const [kind] = next;

            if (kind !== undefined && isKind(kind)) {
              choose(kind);
            }
          }}
        >
          {KINDS.map(({ kind, label: text }) => (
            <ToggleChip key={kind} value={kind}>
              {text}
            </ToggleChip>
          ))}
        </ToggleGroup>
      </div>
      {action.kind === "insert" ? (
        <div className="flex flex-col gap-1 text-caption text-muted-foreground">
          Copy the blocks of
          <ComboboxSelect
            aria-label="Note to copy"
            empty="No notes match."
            options={notes}
            value={action.fileId}
            onValueChange={(fileId) => {
              onAction({ fileId, kind: "insert" });
            }}
          />
        </div>
      ) : null}
      {action.kind === "note" ? (
        <>
          <div className="flex flex-col gap-1 text-caption text-muted-foreground">
            In the folder
            <ComboboxSelect
              aria-label="Folder for the new note"
              empty="No folders match."
              options={folders}
              value={action.folderId}
              onValueChange={(folderId) => {
                onAction({ ...action, folderId });
              }}
            />
          </div>
          <div className="flex flex-col gap-1 text-caption text-muted-foreground">
            Starting from
            <ComboboxSelect
              aria-label="Template note"
              empty="No notes match."
              options={[{ label: "An empty note", value: NO_TEMPLATE }, ...notes]}
              value={action.fromId ?? NO_TEMPLATE}
              onValueChange={(fromId) => {
                onAction({ ...action, fromId: fromId === NO_TEMPLATE ? null : fromId });
              }}
            />
          </div>
        </>
      ) : null}
    </div>
  );
};

/**
 * A button block: pressing it adds a copy of another note's blocks below it, or makes a note in
 * a folder from a template note and opens it.
 */
export const ButtonBlockElement = (props: PlateElementProps) => {
  const { editor, element } = props;
  const readOnly = useReadOnly();
  const { open, setOpen } = useEditPopover();
  const [busy, setBusy] = useState(false);
  const label = stringProp(element, "label") ?? "Button";
  const action = buttonActionOf(element);

  const set = (changes: Record<string, string | undefined>) => {
    const at = editor.api.findPath(element);

    if (at !== undefined) {
      editor.tf.setNodes(changes, { at });
    }
  };

  const press = async () => {
    setBusy(true);
    await pressButton(editor, element, readOnly).catch(() => null);
    setBusy(false);
  };

  return (
    <PlateElement {...props} className="py-1">
      <div contentEditable={false} className="flex items-center gap-1 select-none">
        <Button
          variant="secondary"
          size="compact"
          disabled={busy}
          onClick={() => {
            void press();
          }}
        >
          {label}
        </Button>
        {readOnly ? null : (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
              aria-label="Set up button"
              className={buttonVariants({ size: "icon-compact", variant: "ghost" })}
            >
              <SettingsIcon aria-hidden />
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3">
              <ButtonSetup
                label={label}
                action={action}
                onLabel={(next) => {
                  set({ label: next });
                }}
                onAction={(next) => {
                  set(buttonProps(next));
                }}
              />
            </PopoverContent>
          </Popover>
        )}
      </div>
      {props.children}
    </PlateElement>
  );
};
