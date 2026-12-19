import type { PropertyDef } from "@repo/contract/workspace/properties";
import { dayOf } from "@repo/contract/workspace/views";
import type { View } from "@repo/contract/workspace/views";
import { useNow } from "@repo/views/view-host";
import { viewRowsOf } from "@repo/views/view-rows";
import { useQuery } from "@tanstack/react-query";

import { useWorkspaceQueries } from "../cloud/workspace-context.tsx";

const NO_DEFS: readonly PropertyDef[] = [];

/** A view's files as the workspace reads them, run through its filter, sorts and groups. */
export const useViewRows = (view: View) => {
  const queries = useWorkspaceQueries();
  const read = useQuery(queries.viewRows(view.source));
  const defs = useQuery(queries.properties()).data?.properties ?? NO_DEFS;

  const rows = viewRowsOf({
    defs,
    files: read.data?.files ?? [],
    related: read.data?.related ?? [],
    today: dayOf(useNow()),
    truncated: read.data?.truncated ?? false,
    view,
  });

  return { read, rows };
};
