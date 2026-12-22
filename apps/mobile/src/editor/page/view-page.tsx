"use dom";

// WARNING: zod-jitless stays the first import, or every parse throws under the page's policy.
import "./zod-jitless.ts";
import "./note-page.css";

import type { ListedFile } from "@repo/client/workspace-queries";
import type { PropertyOp } from "@repo/contract/workspace/field-ops";
import type { PropertyDef, PropertySave, PropertyType } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { TooltipProvider } from "@repo/ui/components/tooltip";
import { MotionPolicy } from "@repo/ui/lib/motion-policy";
import { ThemeProvider } from "@repo/ui/lib/theme";
import { ViewBody, ViewTruncated } from "@repo/views/view-body";
import { ViewHostProvider, useNow } from "@repo/views/view-host";
import type { FoundFile, ViewHost } from "@repo/views/view-host";
import { viewRowsOf } from "@repo/views/view-rows";
import { ViewToolbar } from "@repo/views/view-toolbar";
import type { DOMProps } from "expo/dom";

import { isProduction } from "./env.ts";
import { insertPagePolicy } from "./page-policy.ts";

// Expo DOM passes functions only as top-level props, so each of the host's calls is its own.
interface ViewPageProps {
  readonly view: View;
  readonly files: ListedFile[];
  readonly related: ListedFile[];
  readonly defs: PropertyDef[];
  readonly truncated: boolean;
  readonly changeView: (view: View) => void;
  readonly findFiles: (words: string, folderId: string | null) => Promise<FoundFile[]>;
  readonly newNoteIn: (folderId: string, placed: PropertyOp | null) => void;
  readonly openFile: (fileId: string) => void;
  readonly removeProperty: (name: string) => void;
  readonly removeView: (view: View) => void;
  readonly renameProperty: (def: PropertyDef) => void;
  readonly renameView: (view: View) => void;
  readonly retypeProperty: (def: PropertyDef, type: PropertyType) => void;
  readonly saveProperty: (save: PropertySave) => void;
  readonly setProperty: (fileId: string, op: PropertyOp) => void;
  readonly dom?: DOMProps;
}

// this module runs once per web view, inside it, so the policy goes in before anything draws
if (isProduction) {
  insertPagePolicy();
}

// oxlint-disable-next-line no-empty-function -- the page follows the system theme, which nothing here sets
const keepSystemTheme = () => {};

/** A folder's view or a smart folder, drawn by the web's own view code inside the iPhone app. */
const ViewPage = (props: ViewPageProps) => {
  const { view, files, related, defs, truncated } = props;

  const host = {
    changeView: props.changeView,
    // a cover is bytes on this iPhone, which the page has no way to load
    coverUrl: () => null,
    findFiles: props.findFiles,
    newNoteIn: props.newNoteIn,
    openFile: props.openFile,
    removeProperty: props.removeProperty,
    removeView: props.removeView,
    renameProperty: props.renameProperty,
    renameView: props.renameView,
    retypeProperty: props.retypeProperty,
    saveProperty: props.saveProperty,
    setProperty: props.setProperty,
  } satisfies ViewHost;

  const rows = viewRowsOf({ defs, files, related, today: dayOf(useNow()), truncated, view });

  return (
    <ThemeProvider theme="system" setTheme={keepSystemTheme}>
      <MotionPolicy>
        <TooltipProvider>
          <ViewHostProvider host={host}>
            <main className="isolate flex h-dvh flex-col bg-background text-foreground antialiased">
              <div className="flex shrink-0 items-center overflow-x-auto border-b border-border px-3 py-1">
                <ViewToolbar view={view} defs={defs} shown={rows.fields} />
              </div>
              <ViewTruncated rows={rows} />
              <div className="flex min-h-0 flex-1 flex-col overflow-auto">
                <ViewBody view={view} rows={rows} />
              </div>
            </main>
          </ViewHostProvider>
        </TooltipProvider>
      </MotionPolicy>
    </ThemeProvider>
  );
};

export default ViewPage;
