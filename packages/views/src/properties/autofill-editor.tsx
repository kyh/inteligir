import { AUTOFILL_PROMPT_MAX } from "@repo/contract/workspace/properties";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import type { View } from "@repo/contract/workspace/views";
import { Button } from "@repo/ui/components/button";
import { Checkbox } from "@repo/ui/components/checkbox";
import { Textarea } from "@repo/ui/components/textarea";
import { useState } from "react";

type Fillable = Extract<PropertyDef, { readonly type: "text" | "select" | "multi_select" }>;

export const fillable = (def: PropertyDef): def is Fillable =>
  def.type === "text" || def.type === "select" || def.type === "multi_select";

const PLACEHOLDERS = {
  multi_select: "Every option that fits",
  select: "The option that fits best",
  text: "A two-sentence summary",
} satisfies Record<Fillable["type"], string>;

/**
 * Sets what a property fills itself with. A view of a folder can keep the filling to that
 * folder's files; a smart folder's view fills every file.
 */
export const AutofillEditor = ({
  def,
  view,
  onSave,
  onCancel,
}: {
  def: Fillable;
  view: View;
  onSave: (saved: PropertyDef) => void;
  onCancel: () => void;
}) => {
  const folderId = view.source.kind === "folder" ? view.source.folderId : null;

  const [prompt, setPrompt] = useState(def.autofill?.prompt ?? "");

  const [onlyHere, setOnlyHere] = useState(
    def.autofill?.folderId === folderId && folderId !== null,
  );

  const { autofill: _held, ...rest } = def;

  return (
    <form
      className="flex flex-col gap-2 p-1"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({
          ...rest,
          autofill: { folderId: onlyHere ? folderId : null, prompt: prompt.trim() },
        });
      }}
    >
      <p className="m-0 text-body font-medium">Fill {def.name} automatically</p>
      <Textarea
        autoFocus
        aria-label="What to fill in"
        value={prompt}
        maxLength={AUTOFILL_PROMPT_MAX}
        placeholder={PLACEHOLDERS[def.type]}
        onChange={(event) => {
          setPrompt(event.target.value);
        }}
        className="min-h-20"
      />
      <p className="m-0 text-caption text-muted-foreground">
        The agent reads each new or changed file that has no {def.name} yet and fills it in
        {def.type === "text" ? "" : ", picking from its options"}.
      </p>
      {folderId === null ? null : (
        <label className="flex items-center gap-2 text-body">
          <Checkbox
            checked={onlyHere}
            onCheckedChange={(checked) => {
              setOnlyHere(checked);
            }}
          />
          Only files in this folder
        </label>
      )}
      <div className="flex justify-end gap-1.5">
        {def.autofill === undefined ? null : (
          <Button
            type="button"
            variant="ghost"
            className="mr-auto"
            onClick={() => {
              onSave(rest);
            }}
          >
            Stop filling
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={prompt.trim() === ""}>
          Save
        </Button>
      </div>
    </form>
  );
};
