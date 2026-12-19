import { scopeTitle } from "@repo/client/workspace-labels";
import type { PropertyDef } from "@repo/contract/workspace/properties";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import type { EmbeddedView, PageViewChoice } from "#/editor/page/page-views.tsx";
import { useWorkspace } from "#/runtime/workspace-hooks.ts";

const NO_DEFS: readonly PropertyDef[] = [];

const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/**
 * The views a note shows, read here and handed to its page: the page says which it holds, and
 * each redraws as its files change.
 */
export const useEmbeddedViews = () => {
  const { reads } = useWorkspace();
  const queryClient = useQueryClient();
  const [ids, setIds] = useState<readonly string[]>([]);
  const scopes = useQuery({ ...reads.scopes(), enabled: ids.length > 0 });
  const defs = useQuery({ ...reads.properties(), enabled: ids.length > 0 }).data?.properties;
  const views = ids.flatMap((id) => scopes.data?.views.find((view) => view.id === id) ?? []);

  const rows = useQueries({
    queries: views.map((view) => reads.viewRows(view.source)),
  });

  const embedded: Record<string, EmbeddedView | null> = {};

  for (const id of ids) {
    const view = views.find((each) => each.id === id);
    const read = view === undefined ? undefined : rows[views.indexOf(view)]?.data;

    if (scopes.data !== undefined && view === undefined) {
      embedded[id] = null;
    } else if (view !== undefined && read !== undefined) {
      embedded[id] = {
        files: read.files,
        related: read.related,
        truncated: read.truncated,
        view,
      };
    }
  }

  return {
    embeddedDefs: [...(defs ?? NO_DEFS)],
    embeddedViews: embedded,
    viewChoices: async () => {
      const { containers, views: all } = await queryClient.query(reads.scopes());

      return all.map(
        (view) =>
          ({
            id: view.id,
            name: view.name,
            place:
              view.source.kind === "folder"
                ? scopeTitle({ kind: "parent", parentId: view.source.folderId }, containers, "")
                : "Smart folder",
          }) satisfies PageViewChoice,
      );
    },
    watchViews: (next: string[]) => {
      setIds((held) => (sameIds(held, next) ? held : next));
    },
  };
};
