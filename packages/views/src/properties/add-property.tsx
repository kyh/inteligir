import { FILE_FIELD_CAPS } from "@repo/contract/files/file-field-caps";
import { PROPERTY_TYPES, defNamed, newDef } from "@repo/contract/workspace/properties";
import type { PropertyDef, PropertyType } from "@repo/contract/workspace/properties";
import { propertyKeySchema } from "@repo/contract/workspace/workspace-file";
import { Input } from "@repo/ui/components/input";
import { Popover, PopoverContent, PopoverTrigger } from "@repo/ui/components/popover";
import { isImeComposing } from "@repo/ui/lib/ime";
import { Plus as PlusIcon } from "@untitledui/icons";
import { useState } from "react";
import type { ReactNode } from "react";

export const TYPE_LABELS = {
  checkbox: "Checkbox",
  date: "Date",
  email: "Email",
  files: "Files",
  multi_select: "Multi-select",
  number: "Number",
  phone: "Phone",
  relation: "Relation",
  select: "Select",
  status: "Status",
  text: "Text",
  url: "Link",
} satisfies Record<PropertyType, string>;

// Names the workspace keeps for itself: a property can't take them.
const FILE_NAMES = new Set(["title", "kind", "site", "folder", "pinned", "saved", "edited"]);

const ROW = "flex h-8 items-center gap-2 rounded-md px-1.5 text-left text-body hover:bg-hover";

/**
 * Picks a property to add: one the workspace already types, or a new name with a type. A new
 * name's definition comes back with it, for the caller to save.
 */
export const AddProperty = ({
  defs,
  held,
  onPick,
  trigger,
}: {
  defs: readonly PropertyDef[];
  held: readonly string[];
  onPick: (name: string, made: PropertyDef | null) => void;
  trigger?: ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const name = typed.trim();
  const isHeld = (each: string) => held.some((key) => key.toLowerCase() === each.toLowerCase());
  const known = defNamed(defs, name);

  const refused =
    name !== "" &&
    (!propertyKeySchema.safeParse(name).success || FILE_NAMES.has(name.toLowerCase()));

  const offered = defs.filter(
    (def) => !isHeld(def.name) && def.name.toLowerCase().includes(name.toLowerCase()),
  );

  const pick = (picked: string, made: PropertyDef | null) => {
    setOpen(false);
    setTyped("");
    onPick(picked, made);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="-mx-1.5 flex items-center gap-1.5 self-start rounded-[6px] px-1.5 py-1 text-body text-muted-foreground transition-colors duration-80 hover:bg-hover hover:text-foreground">
        {trigger ?? (
          <>
            <PlusIcon className="size-3.5" />
            Add property
          </>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-1 rounded-2xl p-1.5">
        <Input
          autoFocus
          value={typed}
          maxLength={FILE_FIELD_CAPS.line}
          placeholder="Property name"
          aria-label="Property name"
          aria-invalid={refused || undefined}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !isImeComposing(event) &&
              known !== null &&
              !isHeld(known.name)
            ) {
              event.preventDefault();
              pick(known.name, null);
            }
          }}
          className="h-8"
        />
        {refused ? (
          <p role="alert" className="m-0 px-1.5 text-body text-destructive">
            No property can take that name.
          </p>
        ) : null}
        <div className="flex max-h-72 flex-col overflow-y-auto">
          {offered.map((def) => (
            <button
              key={def.name}
              type="button"
              className={ROW}
              onClick={() => {
                pick(def.name, null);
              }}
            >
              <span className="min-w-0 flex-1 truncate">{def.name}</span>
              <span className="text-caption text-muted-foreground">{TYPE_LABELS[def.type]}</span>
            </button>
          ))}
          {name === "" || known !== null || refused ? null : (
            <>
              <p className="m-0 px-1.5 pt-1.5 pb-0.5 text-caption text-muted-foreground">
                New “{name}” as
              </p>
              {PROPERTY_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={ROW}
                  onClick={() => {
                    pick(name, newDef(name, type));
                  }}
                >
                  {TYPE_LABELS[type]}
                </button>
              ))}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
