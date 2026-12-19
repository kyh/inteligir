import { useEffect, useEffectEvent, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { Plate, useEditorRef, usePlateEditor } from "platejs/react";

import { shownTitle } from "@repo/contract/files/file-name";
import type { BodyBlock } from "@repo/contract/workspace/derive-file";
import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";

import { Button } from "@repo/ui/components/button";
import { toast } from "@repo/ui/lib/toast";
import { cn } from "@repo/ui/lib/cn";

import { layBody } from "@repo/editor/headless/body/lay-body";
import { bodyOfValue, editorValueOf } from "@repo/editor/headless/body/note-blocks";
import { Editor, EditorContainer, editorColumnPx } from "@repo/editor/editor-chrome";
import { useEditorProfile } from "@repo/editor/editor-profile";
import { getEditorHostActions, getEditorHostIo } from "@repo/editor/host-io";
import { WRITE_PLACEHOLDER } from "@repo/editor/kits/block-placeholder-kit";
import { editorViewOf } from "@repo/editor/editor-view";
import { PROFILE_KITS } from "@repo/editor/kits/profile-kits";
import { registerLiveEditor } from "@repo/editor/live-editor";
import { OpenFilePlugin } from "@repo/editor/open-file";

import { NoteSaver, takesNoEdit } from "./note-save.ts";
import type { NoteNotice } from "./note-save.ts";
import { Notice } from "./notice.tsx";
import { PasteCapPlugin } from "./paste-cap.ts";
import { readCaret } from "./read-caret.ts";

const CHUNK_BLOCKS = 100;

const MISSING_FILE = "This file isn't in your workspace. It may have been deleted for good.";

const OFFLINE_KEEPS =
  "You're offline. What you type is kept on this device and saves once you're back.";

const NOTICES: Record<NoteNotice, string> = {
  agent: "The agent is editing this note. What you type saves once it's done.",
  conflict:
    "This note changed somewhere else while you were typing, and your last changes weren't saved.",
  deleted: "This file is in Deleted. Restore it to edit it.",
  "file-missing":
    "A file in this note isn't in your workspace anymore, so what you type isn't saved. Remove it to save again.",
  full: "This note is longer than a note can be, so what you type isn't saved. Shorten it, or copy what you need into a new note.",
  offline: OFFLINE_KEEPS,
  "too-large":
    "A block in this note is longer than one block can be, so what you type isn't saved. Split it into shorter blocks.",
};

const SHOW_LATEST = "Show the latest";
const KEEP_MINE = "Save mine as a new note";

export interface OpenNote {
  readonly fileId: string;
  readonly subscribe: (listener: () => void) => () => void;
  readonly holds: () => Promise<boolean>;
  readonly unsaved: () => boolean;
  readonly unloadLoses: () => boolean;
  readonly agentEditing: (callId: string) => void;
  readonly agentEdited: (callId: string) => void;
}

export interface FileEditorProps {
  readonly fileId: string;
  readonly onNote: (note: OpenNote | null) => void;
}

const AnswersForFile = ({ fileId }: { fileId: string }) => {
  const editor = useEditorRef();
  useEffect(() => registerLiveEditor(fileId, editor), [editor, fileId]);

  return null;
};

const keptAsNote = async (mine: { title: string; blocks: readonly BodyBlock[] }) => {
  try {
    await getEditorHostActions().files.createNote({
      blocks: mine.blocks.map(({ block }) => block),
      title: `${shownTitle(mine.title)} (my version)`,
    });

    return true;
  } catch {
    return false;
  }
};

const ConflictChoices = ({ saver }: { saver: NoteSaver }) => {
  const [keeping, setKeeping] = useState(false);

  const keepMine = async () => {
    const mine = saver.mine();

    if (mine === null) {
      return;
    }

    setKeeping(true);
    const kept = await keptAsNote(mine);
    setKeeping(false);

    if (kept) {
      saver.showLatest();
    } else {
      toast.error("Your version couldn't be saved as a new note. Try again.");
    }
  };

  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <Button
        variant="secondary"
        onClick={() => {
          saver.showLatest();
        }}
      >
        {SHOW_LATEST}
      </Button>
      <Button
        variant="secondary"
        disabled={keeping}
        onClick={() => {
          void keepMine();
        }}
      >
        {KEEP_MINE}
      </Button>
    </div>
  );
};

interface SavedSurfaceProps {
  readonly fileId: string;
  readonly saver: NoteSaver;
  readonly blocks: readonly BodyBlock[];
  readonly notice: NoteNotice | null;
}

const SavedSurface = ({ fileId, saver, blocks, notice }: SavedSurfaceProps) => {
  const profile = useEditorProfile();

  const { components, override, viewPlugins } = editorViewOf(profile);

  const editor = usePlateEditor({
    chunking: { chunkSize: CHUNK_BLOCKS, contentVisibilityAuto: false },
    components,
    navigationFeedback: false,
    nodeId: true,
    override,
    plugins: [
      ...PROFILE_KITS[profile],
      ...viewPlugins,
      OpenFilePlugin.configure({ options: { fileId, onFileKeep: saver.keepsFile } }),
      PasteCapPlugin,
    ],
    value: () => editorValueOf(blocks),
  });

  useLayoutEffect(
    () =>
      saver.bind({
        lay: (next) => {
          readCaret(editor);

          return layBody(editor, next);
        },
        mine: () => bodyOfValue(editor.children),
      }),
    [editor, saver],
  );

  return (
    <>
      {notice === null ? null : (
        <Notice profile={profile} text={NOTICES[notice]}>
          {notice === "conflict" ? <ConflictChoices saver={saver} /> : null}
        </Notice>
      )}
      <Plate
        editor={editor}
        readOnly={takesNoEdit(notice)}
        onValueChange={() => {
          saver.edited();
        }}
      >
        <EditorContainer>
          <Editor placeholder={WRITE_PLACEHOLDER} spellCheck={false} />
        </EditorContainer>
        <AnswersForFile fileId={fileId} />
      </Plate>
    </>
  );
};

const FileSurface = ({ fileId, onNote }: FileEditorProps) => {
  const profile = useEditorProfile();
  const host = getEditorHostIo().notes;
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [saver] = useState(() => new NoteSaver(fileId, host, { document, window }));
  const view = useSyncExternalStore(saver.subscribe, saver.view);

  const announce = useEffectEvent((next: OpenNote | null) => {
    onNote(next);
  });

  useEffect(() => {
    saver.start();
    announce(saver);

    return () => {
      announce(null);
      saver.close();
    };
  }, [saver]);

  switch (view.kind) {
    case "missing": {
      return (
        <p className={cn(editorColumnPx(profile), "pt-4 text-body text-muted-foreground")}>
          {MISSING_FILE}
        </p>
      );
    }

    case "opening": {
      return view.stalled ? <Notice profile={profile} text={NEEDS_CONNECTION} /> : null;
    }

    case "open": {
      return (
        <SavedSurface
          key={view.drawn}
          fileId={fileId}
          saver={saver}
          blocks={view.blocks}
          notice={view.notice}
        />
      );
    }

    default: {
      throw new Error(`unexpected ${String(view satisfies never)}`);
    }
  }
};

export const FileEditor = (props: FileEditorProps) => <FileSurface key={props.fileId} {...props} />;
