import { useEffect, useState } from "react";
import { useEditorRef, usePluginOption } from "platejs/react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/components/dialog";
import { Input } from "@repo/ui/components/input";

import { getEditorHostIo } from "@repo/editor/host-io";
import type { ViewChoice } from "@repo/editor/host-io";
import { insertViewBlock } from "@repo/editor/inserts/leaf-blocks";
import { ViewPromptPlugin } from "@repo/editor/view-prompt";

const matches = (choice: ViewChoice, words: string) => {
  const folded = words.trim().toLowerCase();

  return (
    folded === "" ||
    choice.name.toLowerCase().includes(folded) ||
    choice.place.toLowerCase().includes(folded)
  );
};

const ViewChoices = () => {
  const editor = useEditorRef();
  const [choices, setChoices] = useState<readonly ViewChoice[] | null>(null);
  const [words, setWords] = useState("");

  useEffect(() => {
    let live = true;
    const { views } = getEditorHostIo();

    void (async () => {
      const read = views === null ? [] : await views.choices().catch(() => []);

      if (live) {
        setChoices(read);
      }
    })();

    return () => {
      live = false;
    };
  }, []);

  const pick = (choice: ViewChoice) => {
    editor.setOption(ViewPromptPlugin, "open", false);
    insertViewBlock(editor, choice.id);
    editor.tf.focus();
  };

  const shown = (choices ?? []).filter((choice) => matches(choice, words));

  return (
    <div className="flex flex-col gap-3">
      <Input
        autoFocus
        aria-label="Find a view"
        placeholder="Find a view…"
        value={words}
        onChange={(event) => {
          setWords(event.target.value);
        }}
        onKeyDown={(event) => {
          const [first] = shown;

          if (event.key === "Enter" && first !== undefined) {
            pick(first);
          }
        }}
      />
      {choices !== null && shown.length === 0 ? (
        <p className="text-body text-muted-foreground">
          {choices.length === 0
            ? "No views yet. Add one to a folder, or save a smart folder, first."
            : "No view matches."}
        </p>
      ) : null}
      <ul className="m-0 flex max-h-72 list-none flex-col overflow-y-auto p-0">
        {shown.map((choice) => (
          <li key={choice.id} className="m-0 p-0">
            <button
              type="button"
              className="flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted"
              onClick={() => {
                pick(choice);
              }}
            >
              <span className="truncate">{choice.name}</span>
              <span className="shrink-0 text-caption text-muted-foreground">{choice.place}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Picks one of the workspace's views to show inside the note. */
export const ViewPrompt = () => {
  const editor = useEditorRef();
  const open = usePluginOption(ViewPromptPlugin, "open");

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        editor.setOption(ViewPromptPlugin, "open", next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Linked view</DialogTitle>
          <DialogDescription>
            Show a folder&apos;s view or a smart folder here. Edits in it change the files
            themselves.
          </DialogDescription>
        </DialogHeader>
        {open ? <ViewChoices /> : null}
      </DialogContent>
    </Dialog>
  );
};
