import type { readViewInputSchema } from "@repo/contract/rpc/workspace-contract";
import { runView, viewGrouping } from "@repo/contract/workspace/views";
import type { ViewRow } from "@repo/contract/workspace/views";
import type { viewReadSchema } from "@repo/contract/workspace/workspace-wire";
import type { DbExecutor } from "@repo/db/drizzle-client";
import { z } from "zod";

import { viewRows } from "./workspace-listing.ts";
import { propertyDefs } from "./workspace-properties.ts";
import { savedViews } from "./workspace-views.ts";

type ViewRead = z.infer<typeof viewReadSchema>;

type Listed = Awaited<ReturnType<typeof viewRows>>["files"][number];

const cellsSchema = z.record(z.string(), z.json());

const viewRowOf = ({ card, fields, id, updatedAt }: Listed) =>
  ({
    id,
    kind: fields.kind,
    properties: fields.properties,
    savedAt: fields.savedAt,
    title: card.title,
    updatedAt,
    url: fields.url,
  }) satisfies ViewRow;

const answered = ({ card, fields, id }: Listed) => ({
  id,
  kind: fields.kind,
  parentId: fields.parentId,
  pinned: fields.pinnedAt !== null,
  properties: { ...fields.properties },
  savedAt: new Date(fields.savedAt).toISOString(),
  title: card.title,
  url: fields.url,
});

const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

/** A saved view's files as its screen shows them: filtered, sorted, grouped and worked out. */
export const readView = async (
  db: DbExecutor,
  accountId: string,
  input: z.output<typeof readViewInputSchema>,
  now = Date.now(),
) => {
  const { views } = await savedViews(db, accountId);
  const view = views.find(({ id }) => id === input.id);

  if (view === undefined) {
    return null;
  }

  const { files, related, truncated } = await viewRows(db, accountId, view.source);
  const defs = await propertyDefs(db, accountId);
  const grouping = viewGrouping(view, defs);

  const groups = runView(
    grouping,
    files.map((file) => viewRowOf(file)),
    defs,
    input.today ?? utcDay(now),
    { now, related: related.map((file) => viewRowOf(file)) },
  );

  const byId = new Map(files.map((file) => [file.id, file]));
  const grouped = grouping.groupBy !== null;

  const rows = groups.flatMap(({ label, rows: held }) => held.map((row) => ({ label, row })));
  const until = input.cursor + input.limit;

  return {
    cursor: until < rows.length ? until : null,
    files: rows.slice(input.cursor, until).flatMap(({ label, row }) => {
      const file = byId.get(row.id);

      return file === undefined
        ? []
        : [
            {
              ...answered(file),
              computed: row.computed === undefined ? undefined : cellsSchema.parse(row.computed),
              group: grouped ? label : undefined,
            },
          ];
    }),
    groups: grouped ? groups.map(({ label, rows: held }) => ({ files: held.length, label })) : [],
    layout: view.layout,
    name: view.name,
    truncated,
  } satisfies ViewRead;
};
