import type { ListedFile } from "@repo/client/workspace-queries";
import { Button } from "@repo/ui/components/button";
import { useState } from "react";

import { fieldKey, fieldLabel } from "./view-fields.ts";
import { FieldCell, GroupLabel, TitleCell } from "./view-cells.tsx";
import type { ViewRows } from "./view-rows.ts";

// Rows drawn per group before "Show more": a table of thousands of editors is slow to draw.
const SHOWN_AT_ONCE = 300;

export const filesOf = (rows: ViewRows, group: ViewRows["groups"][number]) =>
  group.rows.flatMap((row) => rows.byId.get(row.id) ?? []);

/** Shows a group's first files, then more at a press. */
export const useShown = () => {
  const [shown, setShown] = useState<ReadonlyMap<string, number>>(new Map());

  const shownOf = (key: string | null) => shown.get(key ?? "") ?? SHOWN_AT_ONCE;

  const more = (key: string | null) => {
    setShown((held) => new Map([...held, [key ?? "", shownOf(key) + SHOWN_AT_ONCE]]));
  };

  return { more, shownOf };
};

export const MoreButton = ({ hidden, onMore }: { hidden: number; onMore: () => void }) =>
  hidden <= 0 ? null : (
    <Button variant="ghost" className="self-start" onClick={onMore}>
      Show {String(hidden)} more
    </Button>
  );

const TableRows = ({ files, rows }: { files: readonly ListedFile[]; rows: ViewRows }) =>
  files.map((file) => (
    <tr
      key={file.id}
      className="border-b border-border/60 hover:bg-hover/40"
      data-view-row={file.id}
    >
      <td className="sticky left-0 max-w-80 bg-background px-3 py-1">
        <TitleCell file={file} />
      </td>
      {rows.fields.map((on) => (
        <td key={fieldKey(on)} className="max-w-72 min-w-40 px-1.5 py-0.5 align-middle">
          <FieldCell file={file} on={on} defs={rows.defs} editable />
        </td>
      ))}
    </tr>
  ));

/** Files as rows and their properties as columns, each cell edited in place. */
export const ViewTable = ({ rows, grouped }: { rows: ViewRows; grouped: boolean }) => {
  const { more, shownOf } = useShown();

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="min-w-full border-collapse text-left">
        <thead className="sticky top-0 z-10 bg-background">
          <tr className="border-b border-border">
            <th className="sticky left-0 bg-background px-3 py-2 text-caption text-muted-foreground">
              Title
            </th>
            {rows.fields.map((on) => (
              <th
                key={fieldKey(on)}
                className="px-3 py-2 text-caption whitespace-nowrap text-muted-foreground"
              >
                {fieldLabel(on)}
              </th>
            ))}
          </tr>
        </thead>
        {rows.groups.map((group) => {
          const files = filesOf(rows, group);
          const shown = shownOf(group.key);

          if (grouped && files.length === 0) {
            return null;
          }

          return (
            <tbody key={group.key ?? ""}>
              {grouped ? (
                <tr>
                  <th
                    colSpan={rows.fields.length + 1}
                    className="px-3 pt-4 pb-1 text-left font-normal"
                  >
                    <GroupLabel group={group} />
                  </th>
                </tr>
              ) : null}
              <TableRows files={files.slice(0, shown)} rows={rows} />
              {files.length > shown ? (
                <tr>
                  <td colSpan={rows.fields.length + 1} className="px-3 py-1">
                    <MoreButton
                      hidden={files.length - shown}
                      onMore={() => {
                        more(group.key);
                      }}
                    />
                  </td>
                </tr>
              ) : null}
            </tbody>
          );
        })}
      </table>
    </div>
  );
};
