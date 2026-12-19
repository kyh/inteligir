import { FileEditor } from "@repo/editor/file/file-editor";
import { setFindBarAnchor } from "@repo/editor/find-bar";
import { jumpToFindMatch } from "@repo/editor/find-bar-kit";
import { startPresenting } from "@repo/editor/file/presenting";
import { onLiveEditor } from "@repo/editor/live-editor";
import { shownTitle, UNTITLED } from "@repo/contract/files/file-name";
import type { FileKind } from "@repo/contract/files/file-kind";
import { Button } from "@repo/ui/components/button";
import { cn } from "@repo/ui/lib/cn";
import { platformShortcutModifier } from "@repo/ui/lib/hotkey-spelling";
import { isImeComposing } from "@repo/ui/lib/ime";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft as ArrowLeftIcon,
  LayoutRight as PanelRightIcon,
  Play as PlayIcon,
} from "@untitledui/icons";
import { useEffect, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

import {
  useWorkspaceQueries,
  useWorkspaceWrites,
  usePageWorkspace,
} from "../cloud/workspace-context.tsx";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { workspaceGoes, useWorkspaceAddress } from "../workspace-history.ts";
import { shortcutFor } from "../shortcuts.ts";
import { TopBar } from "../top-bar.tsx";
import { Attachments, FilePane, FileStage, ReadingNotice, SourceHeader } from "./file-stages.tsx";

const PresentButton = ({ fileId, kind }: { fileId: string; kind: FileKind | null }) =>
  kind === "md" || kind === "folder" ? (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Present"
      onClick={() => {
        startPresenting(fileId);
      }}
    >
      <PlayIcon />
    </Button>
  ) : null;

export interface FileViewProps {
  readonly fileId: string;
}

const TitleField = ({
  fileId,
  title,
  placeholder,
}: {
  fileId: string;
  title: string;
  placeholder: string;
}) => {
  const retitle = useMutation(useWorkspaceWrites().organize("The title couldn't be changed."));
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    const next = (draft ?? title).trim();
    setDraft(null);

    if (next !== "" && next !== title) {
      retitle.mutate({ ids: [fileId], title: next });
    }
  };

  return (
    <input
      aria-label="Title"
      spellCheck={false}
      className="min-w-0 flex-1 truncate bg-transparent text-title font-semibold outline-none"
      value={draft ?? title}
      placeholder={placeholder}
      onChange={(event) => {
        setDraft(event.target.value);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (isImeComposing(event)) {
          return;
        }

        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
      }}
    />
  );
};

const FindBarAnchor = () => <div ref={setFindBarAnchor} className="relative" />;

const EditorScroller = ({ children }: { children: ReactNode }) => (
  <div className="min-h-0 flex-1 overflow-y-auto" data-editor-scroller="">
    {children}
  </div>
);

export const FileView = ({ fileId }: FileViewProps) => {
  const { frame } = usePageWorkspace();
  const commands = useWorkspaceCommands();
  const file = useQuery(useWorkspaceQueries().file(fileId));
  const modifier = platformShortcutModifier();
  const { find } = useWorkspaceAddress();

  useEffect(() => {
    if (find === null) {
      return;
    }

    return onLiveEditor(fileId, (editor) => {
      jumpToFindMatch(editor, find, 0);
      workspaceGoes.dropFind();
    });
  }, [find, fileId]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (shortcutFor(event.nativeEvent, "file", modifier)?.action === "back-to-workspace") {
      event.preventDefault();
      commands.closeFile();
    }
  };

  const held = file.data ?? null;

  const split =
    held !== null &&
    held.fields.originalSha !== null &&
    held.fields.kind === "image" &&
    held.card.words > 0;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the view's own Escape, which every control inside it hands up unless it holds the key itself
    <div className="flex h-full min-h-0 flex-col" data-file-id={fileId} onKeyDown={onKeyDown}>
      <TopBar className="px-3">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to the workspace"
          onClick={() => {
            commands.closeFile();
          }}
        >
          <ArrowLeftIcon />
        </Button>
        {held === null ? (
          <span className="flex-1" />
        ) : (
          <TitleField
            key={fileId}
            fileId={fileId}
            title={held.fields.title}
            placeholder={held.fields.url === null ? UNTITLED : held.card.title}
          />
        )}
        <PresentButton fileId={fileId} kind={held?.fields.kind ?? null} />
        <Button
          variant="ghost"
          size="icon"
          aria-label="Info and the agent"
          onClick={() => {
            frame.togglePanel();
          }}
        >
          <PanelRightIcon />
        </Button>
      </TopBar>
      <FindBarAnchor />
      <div className={cn("flex min-h-0 flex-1 flex-col", split && "lg:flex-row")}>
        {held !== null && split ? (
          <FilePane fields={held.fields} title={shownTitle(held.card.title)} />
        ) : null}
        <EditorScroller>
          {held === null ? null : (
            <>
              <SourceHeader fields={held.fields} />
              <ReadingNotice fields={held.fields} />
              <Attachments fileId={fileId} />
              {split ? (
                <p className="m-0 px-8 pt-4 text-caption text-muted-foreground">
                  The words read from this picture. Fix anything it misread right here.
                </p>
              ) : (
                <FileStage fields={held.fields} title={shownTitle(held.card.title)} />
              )}
              {held.fields.kind === "pdf" && held.fields.originalSha !== null ? (
                <p className="m-0 px-8 pt-4 text-caption text-muted-foreground">
                  The text read from this PDF, which search and the agent read.
                </p>
              ) : null}
              {(held.fields.kind === "audio" || held.fields.kind === "video") &&
              held.fields.originalSha !== null &&
              held.card.words > 0 ? (
                <p className="m-0 px-8 pt-4 text-caption text-muted-foreground">
                  What&apos;s said in this recording, which search and the agent read. Fix anything
                  it misheard right here.
                </p>
              ) : null}
            </>
          )}
          <FileEditor
            fileId={fileId}
            onNote={(opened) => {
              frame.setOpenNote(opened);
            }}
          />
        </EditorScroller>
      </div>
    </div>
  );
};
