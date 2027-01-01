"use client";

import { useEffect, useId, useState } from "react";
import { refusalText } from "@repo/contract/client/orpc-error";
import { NOTES_PATH } from "@repo/contract/paths";
import type { OpenNote } from "@repo/contract/vault/tools-contract";
import { toast } from "@repo/ui/components/sonner";
import { Button } from "@repo/ui/components/ui/button";
import { Textarea } from "@repo/ui/components/ui/textarea";
import { saveEdit } from "@repo/vault-sync/save-edit";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { noteAddress, noteNames } from "#/lib/note-address.ts";
import { siteConfig } from "#/lib/site-config.ts";
import { orpc } from "#/orpc/browser.ts";
import { NoteText } from "./note-text.tsx";
import { Waiting } from "./waiting.tsx";

const { create, read, save } = orpc.vault.notes;

const SITE = { create: create.call, read: read.call, save: save.call };

const isMarkdown = (path: string) => path.toLowerCase().endsWith(".md");

interface EditorProps {
  onDone: () => void;
  opened: OpenNote;
}

const Editor = ({ onDone, opened }: EditorProps) => {
  const id = useId();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [edited, setEdited] = useState(opened.text);
  const isChanged = edited !== opened.text;

  const saving = useMutation({
    mutationFn: async () =>
      await saveEdit(SITE, { edited, from: siteConfig.name, opened, path: opened.path }),
    onError: (error) => {
      toast.error(refusalText(error, "The note couldn’t be saved. Try again."));
    },
    onSuccess: async ({ kept, path }) => {
      await queryClient.invalidateQueries({ queryKey: orpc.vault.notes.key() });

      if (kept === "beside") {
        toast.error(
          "This note also changed elsewhere, on the same lines. Yours is kept beside it.",
        );
        router.push(noteAddress(path));
      }

      onDone();
    },
  });

  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => {
      if (isChanged) {
        event.preventDefault();
      }
    };

    window.addEventListener("beforeunload", ask);

    return () => {
      window.removeEventListener("beforeunload", ask);
    };
  }, [isChanged]);

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        saving.mutate();
      }}
    >
      <label htmlFor={id} className="sr-only">
        Text of the note
      </label>
      <Textarea
        id={id}
        className="max-h-none min-h-80"
        value={edited}
        readOnly={saving.isPending}
        onChange={(event) => {
          setEdited(event.target.value);
        }}
      />
      <div className="flex gap-2">
        <Button type="submit" loading={saving.isPending} disabled={!isChanged}>
          Save
        </Button>
        <Button type="button" variant="ghost" disabled={saving.isPending} onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
};

const Opened = ({ note }: { note: OpenNote }) => {
  const [opened, setOpened] = useState(note.text === "" ? note : null);

  if (opened !== null) {
    return (
      <Editor
        opened={opened}
        onDone={() => {
          setOpened(null);
        }}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        {note.next === null ? (
          <Button
            size="compact"
            variant="tertiary"
            onClick={() => {
              setOpened(note);
            }}
          >
            Edit
          </Button>
        ) : (
          <p className="text-muted-foreground">
            This note is too long to edit here, and this is its first part. Obsidian has all of it.
          </p>
        )}
      </div>
      {isMarkdown(note.path) ? (
        <NoteText text={note.text} />
      ) : (
        <pre className="overflow-x-auto">{note.text}</pre>
      )}
    </>
  );
};

export const Note = ({ path }: { path: string }) => {
  const { data, error, isPending } = useQuery(read.queryOptions({ input: { path } }));
  const { folder, name } = noteNames(path);

  return (
    <>
      <header className="space-y-2">
        <p className="text-muted-foreground">
          <Link href={NOTES_PATH} className="hover:text-foreground">
            Notes
          </Link>
          {folder === "" ? null : ` / ${folder.replaceAll("/", " / ")}`}
        </p>
        <h1 className="text-display text-strong wrap-anywhere">{name}</h1>
      </header>
      {isPending ? <Waiting>Opening</Waiting> : null}
      {data === undefined ? null : <Opened note={data} />}
      {data === undefined && error !== null ? (
        <p role="alert">{refusalText(error, "This note couldn’t be opened. Try again.")}</p>
      ) : null}
    </>
  );
};
