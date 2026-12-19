import {
  BLANK_AUTOMATION,
  automationDraftOf,
  automationOfDraft,
  automationSentence,
  draftReady,
  shownValueText,
  valueFromText,
} from "@repo/client/automations";
import type { AutomationDraft } from "@repo/client/automations";
import { folderPaths } from "@repo/client/folder-paths";
import type { Automation } from "@repo/contract/workspace/automations";
import type { JsonValue } from "@repo/contract/workspace/canonical-json";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { Button } from "@repo/ui/components/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@repo/ui/components/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input, fieldClasses } from "@repo/ui/components/input";
import { Switch } from "@repo/ui/components/switch";
import { cn } from "@repo/ui/lib/cn";
import { confirm } from "@repo/ui/lib/confirm";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DotsHorizontal as MoreIcon, Plus as PlusIcon } from "@untitledui/icons";
import { useState } from "react";

import { showRefusal } from "../cloud/show-refusal.ts";
import { CellAnswer } from "../cloud/needs-connection.tsx";
import { newId } from "../cloud/new-id.ts";
import { usePageWorkspace, useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { Row, Section } from "./settings-chrome.tsx";

const SELECT = cn(fieldClasses, "h-9 px-2");
const NONE = "";

const ValueField = ({
  def,
  label,
  empty,
  value,
  onChange,
}: {
  def: PropertyDef | undefined;
  label: string;
  empty: string;
  value: JsonValue | undefined;
  onChange: (next: JsonValue | undefined) => void;
}) => {
  if (def !== undefined && "options" in def) {
    return (
      <select
        aria-label={label}
        className={SELECT}
        value={shownValueText(value)}
        onChange={(event) => {
          const picked = event.target.value;
          onChange(picked === NONE ? undefined : picked);
        }}
      >
        <option value={NONE}>{empty}</option>
        {def.options.map((option) => (
          <option key={option.name} value={option.name}>
            {option.name}
          </option>
        ))}
      </select>
    );
  }

  if (def?.type === "checkbox") {
    return (
      <select
        aria-label={label}
        className={SELECT}
        value={shownValueText(value)}
        onChange={(event) => {
          const picked = event.target.value;
          onChange(picked === NONE ? undefined : picked === "true");
        }}
      >
        <option value={NONE}>{empty}</option>
        <option value="true">Checked</option>
        <option value="false">Unchecked</option>
      </select>
    );
  }

  return (
    <Input
      aria-label={label}
      placeholder={empty}
      value={shownValueText(value)}
      onChange={(event) => {
        onChange(valueFromText(def, event.target.value));
      }}
    />
  );
};

const FolderPick = ({
  label,
  none,
  value,
  onChange,
}: {
  label: string;
  none: string;
  value: string | null;
  onChange: (next: string | null) => void;
}) => {
  const containers = useQuery(useWorkspaceQueries().scopes()).data?.containers ?? [];

  return (
    <select
      aria-label={label}
      className={SELECT}
      value={value ?? NONE}
      onChange={(event) => {
        const picked = event.target.value;
        onChange(picked === NONE ? null : picked);
      }}
    >
      <option value={NONE}>{none}</option>
      {folderPaths(containers).map((folder) => (
        <option key={folder.id} value={folder.id}>
          {folder.label}
        </option>
      ))}
    </select>
  );
};

const PropertyPick = ({
  defs,
  label,
  value,
  onChange,
}: {
  defs: readonly PropertyDef[];
  label: string;
  value: string;
  onChange: (next: string) => void;
}) => (
  <select
    aria-label={label}
    className={SELECT}
    value={value}
    onChange={(event) => {
      onChange(event.target.value);
    }}
  >
    <option value={NONE}>Pick a property</option>
    {defs.map((def) => (
      <option key={def.name} value={def.name}>
        {def.name}
      </option>
    ))}
  </select>
);

const useAutomationWrites = () => {
  const { orpc } = usePageWorkspace().wire;
  const queryClient = useQueryClient();

  const refreshed = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.workspace.automations.key() });
  };

  return { orpc, refreshed };
};

const AutomationEditor = ({
  initial,
  onSaved,
}: {
  initial: AutomationDraft;
  onSaved: () => void;
}) => {
  const { orpc, refreshed } = useAutomationWrites();
  const defs = useQuery(useWorkspaceQueries().properties()).data?.properties ?? [];
  const [draft, setDraft] = useState(initial);
  const defOf = (name: string) => defs.find((def) => def.name === name);

  const save = useMutation(
    orpc.workspace.automations.save.mutationOptions({
      onError: showRefusal("The automation couldn't be saved."),
      onSuccess: async () => {
        await refreshed();
        onSaved();
      },
    }),
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({ automation: automationOfDraft(draft), opId: newId() });
      }}
    >
      <label className="flex flex-col gap-1.5 text-body">
        Name
        <Input
          aria-label="Name"
          maxLength={100}
          placeholder="File finished tasks"
          value={draft.name}
          onChange={(event) => {
            setDraft({ ...draft, name: event.target.value });
          }}
        />
      </label>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-body">When</legend>
        <PropertyPick
          defs={defs}
          label="When this property changes"
          value={draft.property}
          onChange={(property) => {
            setDraft({ ...draft, is: undefined, property });
          }}
        />
        <ValueField
          def={defOf(draft.property)}
          label="To this value"
          empty="To any value"
          value={draft.is}
          onChange={(is) => {
            setDraft({ ...draft, is });
          }}
        />
        <FolderPick
          label="On files in"
          none="On files anywhere"
          value={draft.folderId}
          onChange={(folderId) => {
            setDraft({ ...draft, folderId });
          }}
        />
      </fieldset>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-body">Then</legend>
        <PropertyPick
          defs={defs}
          label="Set this property"
          value={draft.setProperty}
          onChange={(setProperty) => {
            setDraft({ ...draft, setProperty, setValue: undefined });
          }}
        />
        {draft.setProperty === "" ? null : (
          <ValueField
            def={defOf(draft.setProperty)}
            label="To"
            empty="Clear it"
            value={draft.setValue}
            onChange={(setValue) => {
              setDraft({ ...draft, setValue });
            }}
          />
        )}
        <FolderPick
          label="Move the file to"
          none="Leave the file where it is"
          value={draft.moveTo}
          onChange={(moveTo) => {
            setDraft({ ...draft, moveTo });
          }}
        />
      </fieldset>
      <Button type="submit" className="self-end" disabled={!draftReady(draft) || save.isPending}>
        Save automation
      </Button>
    </form>
  );
};

const AutomationItem = ({
  rule,
  folderTitle,
  onEdit,
}: {
  rule: Automation;
  folderTitle: (folderId: string) => string;
  onEdit: () => void;
}) => {
  const { orpc, refreshed } = useAutomationWrites();

  const save = useMutation(
    orpc.workspace.automations.save.mutationOptions({
      onError: showRefusal("The automation couldn't be switched."),
      onSuccess: refreshed,
    }),
  );

  const remove = useMutation(
    orpc.workspace.automations.remove.mutationOptions({
      onError: showRefusal("The automation couldn't be deleted."),
      onSuccess: refreshed,
    }),
  );

  const askRemove = async () => {
    const sure = await confirm({
      body: "Files it already changed stay as they are.",
      confirmLabel: "Delete",
      destructive: true,
      title: `Delete “${rule.name}”?`,
    });

    if (sure) {
      remove.mutate({ id: rule.id, opId: newId() });
    }
  };

  return (
    <Row label={rule.name} description={automationSentence(rule, folderTitle)}>
      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="ghost" size="icon" aria-label={`More for ${rule.name}`} />}
          >
            <MoreIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}>Edit…</DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onClick={() => {
                void askRemove();
              }}
            >
              Delete…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="-mr-2.5 flex">
          <Switch
            aria-label={`Run ${rule.name}`}
            checked={!rule.paused}
            disabled={save.isPending}
            onCheckedChange={(on) => {
              save.mutate({ automation: { ...rule, paused: !on }, opId: newId() });
            }}
          />
        </span>
      </div>
    </Row>
  );
};

export const AutomationsSection = () => {
  const queries = useWorkspaceQueries();
  const automations = useQuery(queries.automations());
  const containers = useQuery(queries.scopes()).data?.containers ?? [];
  const titles = new Map(folderPaths(containers).map((folder) => [folder.id, folder.label]));
  const [draft, setDraft] = useState<{ value: AutomationDraft; editing: boolean } | null>(null);

  const folderTitle = (folderId: string) => titles.get(folderId) ?? "a deleted folder";

  return (
    <Section id="automations" title="Automations">
      <Row
        label="Change files when a property changes"
        description="Set other properties or move the file, right away, every time."
      >
        <Button
          variant="secondary"
          onClick={() => {
            setDraft({ editing: false, value: BLANK_AUTOMATION });
          }}
        >
          <PlusIcon />
          New automation
        </Button>
      </Row>
      <CellAnswer query={automations} failed="Your automations couldn't be read.">
        {(data) =>
          data.automations.map((rule) => (
            <AutomationItem
              key={rule.id}
              rule={rule}
              folderTitle={folderTitle}
              onEdit={() => {
                setDraft({ editing: true, value: automationDraftOf(rule) });
              }}
            />
          ))
        }
      </CellAnswer>
      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDraft(null);
          }
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogTitle>
            {draft?.editing === true ? "Edit automation" : "New automation"}
          </DialogTitle>
          <DialogDescription>
            What it writes never sets off another automation. Undo takes its changes back too.
          </DialogDescription>
          {draft === null ? null : (
            <AutomationEditor
              key={draft.value.id ?? "new"}
              initial={draft.value}
              onSaved={() => {
                setDraft(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </Section>
  );
};
