import type { View } from "@repo/contract/workspace/views";
import { ViewBody, ViewTruncated } from "@repo/views/view-body";
import { ViewToolbar } from "@repo/views/view-toolbar";
import { Button } from "@repo/ui/components/button";
import { formatCount } from "@repo/ui/lib/plural";
import { Plus as PlusIcon } from "@untitledui/icons";

import { Unanswered } from "../cloud/needs-connection.tsx";
import { cellStanding } from "../cloud/cell-standing.ts";
import { TopBar } from "../top-bar.tsx";
import { useWorkspaceCommands } from "../workspace/workspace-commands-context.tsx";
import { ViewTabs } from "./view-tabs.tsx";
import { useViewRows } from "./view-rows.ts";

/** A view drawn over its files: a folder's tab, or a smart folder over every file. */
export const ViewPage = ({ view, title }: { view: View; title: string }) => {
  const commands = useWorkspaceCommands();
  const { read, rows } = useViewRows(view);
  const standing = cellStanding(read);
  const shown = rows.groups.reduce((total, group) => total + group.rows.length, 0);
  const folderId = view.source.kind === "folder" ? view.source.folderId : null;

  const toolbar = <ViewToolbar view={view} defs={rows.defs} shown={rows.fields} />;

  return (
    <div className="flex h-full min-h-0 flex-col" data-view={view.id}>
      <TopBar className="px-4">
        <h1 className="m-0 truncate text-title font-semibold">{title}</h1>
        {read.data === undefined ? null : (
          <span className="text-body text-muted-foreground tabular-nums">{formatCount(shown)}</span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="secondary"
            onClick={() => {
              if (folderId === null) {
                commands.newNote();
              } else {
                commands.newNoteIn(folderId);
              }
            }}
          >
            <PlusIcon />
            New
          </Button>
        </div>
      </TopBar>
      {folderId === null ? (
        <div className="flex shrink-0 items-center border-b border-border px-4 py-1">{toolbar}</div>
      ) : (
        <ViewTabs folderId={folderId} current={view.id}>
          {toolbar}
        </ViewTabs>
      )}
      <ViewTruncated rows={rows} />
      {standing.kind === "answered" ? (
        <ViewBody view={view} rows={rows} />
      ) : (
        <Unanswered standing={standing} failed="This view couldn't be read." />
      )}
    </div>
  );
};
