"use dom";

// WARNING: zod-jitless stays the first import, or every save throws under the page's policy.
import "./zod-jitless.ts";
import "./note-page.css";

import type { DOMProps } from "expo/dom";
import { useEffect, useState } from "react";
import { EditorProfileProvider } from "@repo/editor/editor-profile";
import { ViewEmbedProvider } from "@repo/editor/view-embed";
import { FileEditor } from "@repo/editor/file/file-editor";
import { startPresenting, usePresenting } from "@repo/editor/file/presenting";
import { onLiveEditor } from "@repo/editor/live-editor";
import { ConfirmDialogHost } from "@repo/ui/components/confirm-dialog";
import { Toaster } from "@repo/ui/components/sonner";
import { TooltipProvider } from "@repo/ui/components/tooltip";
import { MotionPolicy } from "@repo/ui/lib/motion-policy";
import { ThemeProvider } from "@repo/ui/lib/theme";

import { isProduction } from "./env.ts";
import { installPageHost } from "./page-host.ts";
import { PageViewsProvider, drawView, pageViews } from "./page-views.tsx";
import type { PageViewProps } from "./page-views.tsx";
import type { PageProps } from "./page-host.ts";
import { insertPagePolicy } from "./page-policy.ts";

interface NotePageProps extends PageProps, PageViewProps {
  readonly dom?: DOMProps;
  /** Counts the times the screen's Present was pressed: each new count starts presenting. */
  readonly presents?: number;
  /** Told each time the note starts or stops presenting, so the screen can hide its bars. */
  readonly presenting?: (on: boolean) => void;
}

// oxlint-disable-next-line no-empty-function -- the note page follows the system theme, which nothing here sets
const keepSystemTheme = () => {};

const NotePage = (props: NotePageProps) => {
  const { focus, fileId, presents = 0, presenting } = props;
  const presentingNow = usePresenting(fileId);

  // oxlint-disable-next-line react/hook-use-state -- a per-mount constant: React's lazy initializer, no setter exists
  const [{ host, views }] = useState(() => {
    if (isProduction) {
      insertPagePolicy();
    }

    const embeds = pageViews(props);

    return { host: installPageHost(props, embeds.views), views: embeds };
  });

  useEffect(() => {
    host.follow(props);
    views.follow(props);
  });
  useEffect(() => {
    if (presents > 0) {
      startPresenting(fileId);
    }
  }, [presents, fileId]);
  useEffect(() => {
    presenting?.(presentingNow);
  }, [presenting, presentingNow]);
  useEffect(() => {
    if (!focus) {
      return;
    }

    return onLiveEditor(fileId, (editor) => {
      editor.tf.focus({ edge: "endEditor" });
    });
  }, [focus, fileId]);

  return (
    <ThemeProvider theme="system" setTheme={keepSystemTheme}>
      <MotionPolicy>
        <TooltipProvider>
          <EditorProfileProvider profile="touch">
            <main
              data-editor-scroller=""
              className="isolate h-dvh overflow-y-auto bg-background pt-[env(safe-area-inset-top)] text-foreground antialiased"
            >
              <PageViewsProvider bridge={views.bridge}>
                <ViewEmbedProvider draw={drawView}>
                  <FileEditor
                    fileId={fileId}
                    onNote={(note) => {
                      host.noteIs(note);
                    }}
                  />
                </ViewEmbedProvider>
              </PageViewsProvider>
            </main>
          </EditorProfileProvider>
          <ConfirmDialogHost />
          <Toaster position="top-center" />
        </TooltipProvider>
      </MotionPolicy>
    </ThemeProvider>
  );
};

export default NotePage;
