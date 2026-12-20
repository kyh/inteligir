import { useEffect, useEffectEvent, useLayoutEffect, useState, useSyncExternalStore } from "react";
import type { SlateEditor } from "platejs";
import { Plate, useEditorRef, usePlateEditor } from "platejs/react";

import { NEEDS_CONNECTION } from "@repo/contract/needs-connection";

import { cn } from "@repo/ui/lib/cn";

import { bodyRootOf } from "@repo/editor/headless/body/body-doc";
import { Editor, EditorContainer, editorColumnPx } from "@repo/editor/editor-chrome";
import { useEditorProfile } from "@repo/editor/editor-profile";
import { getEditorHostIo } from "@repo/editor/host-io";
import { WRITE_PLACEHOLDER } from "@repo/editor/kits/block-placeholder-kit";
import { editorViewOf } from "@repo/editor/editor-view";
import { PROFILE_KITS } from "@repo/editor/kits/profile-kits";
import { NestedEditorProvider } from "@repo/editor/nested-editor";
import { registerLiveEditor } from "@repo/editor/live-editor";
import { OpenFilePlugin } from "@repo/editor/open-file";

import { NoteDoc, takesNoEdit } from "./note-doc.ts";
import type { NoteNotice } from "./note-doc.ts";
import { Notice } from "./notice.tsx";
import { PasteCapPlugin } from "./paste-cap.ts";
import { Presentation } from "./presentation.tsx";
import { stopPresenting, usePresenting } from "./presenting.ts";
import { joinSharedBody, sharedBodyKit } from "./shared-body.ts";

const CHUNK_BLOCKS = 100;

const MISSING_FILE = "This file isn't in your workspace. It may have been deleted for good.";

const OFFLINE_KEEPS =
  "You're offline. What you type is kept on this device and saves once you're back.";

const NOTICES: Record<NoteNotice, string> = {
  deleted: "This file is in Deleted. Restore it to edit it.",
  "file-missing":
    "A file in this note isn't in your workspace anymore, so what you type isn't saved. Remove it to save again.",
  full: "This note is longer than a note can be, so what you type isn't saved. Shorten it, or copy what you need into a new note.",
  offline: OFFLINE_KEEPS,
  "too-large":
    "A block in this note is longer than one block can be, so what you type isn't saved. Split it into shorter blocks.",
};

export interface OpenNote {
  readonly fileId: string;
  readonly subscribe: (listener: () => void) => () => void;
  readonly holds: () => Promise<boolean>;
  readonly unsaved: () => boolean;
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

interface SharedSurfaceProps {
  readonly fileId: string;
  readonly note: NoteDoc;
  readonly notice: NoteNotice | null;
}

const SharedSurface = ({ fileId, note, notice }: SharedSurfaceProps) => {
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
      ...sharedBodyKit(bodyRootOf(note.doc)),
      OpenFilePlugin.configure({ options: { fileId, onFileKeep: note.keepsFile } }),
      PasteCapPlugin,
    ],
    skipInitialization: true,
  });

  // Plate draws nothing for an editor with no children and would not look again, so the editor
  // is drawn once it has joined the document. Joining in an effect, not as the editor is made,
  // leaves no editor joined that React made and dropped, as its development mode does.
  const [joined, setJoined] = useState<SlateEditor | null>(null);
  const presenting = usePresenting(fileId);

  useLayoutEffect(() => {
    const leave = joinSharedBody(editor);
    // oxlint-disable-next-line react/set-state-in-effect -- drawn once joined to the document, an outside system
    setJoined(editor);

    return leave;
  }, [editor]);

  if (joined !== editor) {
    return null;
  }

  const parts = {
    components,
    depth: 0,
    override,
    plugins: [...PROFILE_KITS[profile], ...viewPlugins],
  };

  return (
    <NestedEditorProvider parts={parts}>
      {presenting ? (
        <Presentation blocks={editor.children} parts={parts} onClose={stopPresenting} />
      ) : null}
      {notice === null ? null : <Notice profile={profile} text={NOTICES[notice]} />}
      <Plate editor={editor} readOnly={takesNoEdit(notice)}>
        <EditorContainer>
          <Editor placeholder={WRITE_PLACEHOLDER} spellCheck={false} />
        </EditorContainer>
        <AnswersForFile fileId={fileId} />
      </Plate>
    </NestedEditorProvider>
  );
};

const FileSurface = ({ fileId, onNote }: FileEditorProps) => {
  const profile = useEditorProfile();
  const host = getEditorHostIo().notes;
  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [note] = useState(() => new NoteDoc(fileId, host));
  const view = useSyncExternalStore(note.subscribe, note.view);

  const announce = useEffectEvent((next: OpenNote | null) => {
    onNote(next);
  });

  useEffect(() => {
    void note.start();
    announce(note);

    return () => {
      announce(null);
      note.close();
    };
  }, [note]);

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
      return <SharedSurface fileId={fileId} note={note} notice={view.notice} />;
    }

    default: {
      throw new Error(`unexpected ${String(view satisfies never)}`);
    }
  }
};

export const FileEditor = (props: FileEditorProps) => <FileSurface key={props.fileId} {...props} />;
