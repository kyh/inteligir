import { scopeTitle } from "@repo/client/workspace-labels";
import type { View } from "@repo/contract/workspace/views";
import { ViewBody, ViewTruncated } from "@repo/views/view-body";
import { ViewToolbar } from "@repo/views/view-toolbar";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight as ArrowUpRightIcon } from "@untitledui/icons";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";
import { workspaceGoes } from "../workspace-history.ts";
import { useViewRows } from "./view-rows.ts";

const EmbeddedView = ({ view, title }: { view: View; title: string }) => {
  const { read, rows } = useViewRows(view);

  return (
    <div className="flex flex-col" data-view={view.id}>
      <div className="flex flex-wrap items-center gap-x-2 border-b border-border px-3 py-1">
        <button
          type="button"
          className="flex max-w-[50%] shrink-0 items-center gap-1 rounded-sm font-semibold transition-colors hover:text-primary"
          onClick={() => {
            workspaceGoes.showView(view);
          }}
        >
          <span className="truncate">{title}</span>
          <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
        <div className="ml-auto">
          <ViewToolbar view={view} defs={rows.defs} shown={rows.fields} />
        </div>
      </div>
      <ViewTruncated rows={rows} />
      {read.data === undefined ? (
        <p className="m-0 px-3 py-2 text-muted-foreground">
          {read.isError ? "This view couldn't be read." : "Reading…"}
        </p>
      ) : (
        <div className="max-h-[480px] overflow-auto">
          <ViewBody view={view} rows={rows} />
        </div>
      )}
    </div>
  );
};

/** A view drawn inside a note: the same view as its own page, edits and all. */
export const ViewEmbed = ({ viewId }: { viewId: string }) => {
  const queries = useWorkspaceQueries();
  const scopes = useQuery(queries.scopes());
  const view = scopes.data?.views.find((each) => each.id === viewId);

  if (view === undefined) {
    return (
      <p className="m-0 px-3 py-2 text-muted-foreground">
        {scopes.data === undefined ? "Reading…" : "This view was deleted."}
      </p>
    );
  }

  const title =
    view.source.kind === "folder"
      ? scopeTitle(
          { kind: "parent", parentId: view.source.folderId },
          scopes.data?.containers ?? [],
          view.name,
        )
      : view.name;

  return <EmbeddedView view={view} title={title} />;
};
