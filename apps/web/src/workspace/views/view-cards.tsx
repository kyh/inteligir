import type { ListedFile } from "@repo/client/workspace-queries";
import { MediaCardCover } from "@repo/ui/components/media-card";

import { fileUrl } from "../cloud/workspace-files.ts";
import { coverOf } from "../workspace/file-labels.ts";
import { FieldCell, GroupLabel, TitleCell, hasValue } from "./view-cells.tsx";
import { fieldKey } from "./view-fields.ts";
import type { ViewRows } from "./view-rows.ts";
import { MoreButton, filesOf, useShown } from "./view-table.tsx";

const Values = ({ file, rows }: { file: ListedFile; rows: ViewRows }) =>
  rows.fields
    .filter((on) => hasValue(file, on))
    .map((on) => (
      <span key={fieldKey(on)} className="flex max-w-56 min-w-0 text-body">
        <FieldCell file={file} on={on} defs={rows.defs} editable={false} />
      </span>
    ));

const ListRow = ({ file, rows }: { file: ListedFile; rows: ViewRows }) => (
  <li
    className="flex min-h-9 items-center gap-3 border-b border-border/60 px-3"
    data-view-row={file.id}
  >
    <span className="min-w-0 flex-1">
      <TitleCell file={file} />
    </span>
    <span className="flex shrink-0 items-center gap-3 overflow-hidden">
      <Values file={file} rows={rows} />
    </span>
  </li>
);

const GalleryCard = ({ file, rows }: { file: ListedFile; rows: ViewRows }) => {
  const cover = coverOf(file);

  return (
    <li
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
      data-view-card={file.id}
    >
      <MediaCardCover>
        {cover === null ? null : <img src={fileUrl(cover)} alt="" loading="lazy" />}
      </MediaCardCover>
      <div className="flex flex-col gap-1.5 p-2.5">
        <TitleCell file={file} />
        <Values file={file} rows={rows} />
      </div>
    </li>
  );
};

/** Files as rows of a list, or as cards with their covers, grouped when the view groups. */
export const ViewCards = ({
  rows,
  grouped,
  gallery,
}: {
  rows: ViewRows;
  grouped: boolean;
  gallery: boolean;
}) => {
  const { more, shownOf } = useShown();

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-4">
      {rows.groups.map((group) => {
        const files = filesOf(rows, group);
        const shown = shownOf(group.key);

        if (grouped && files.length === 0) {
          return null;
        }

        return (
          <section
            key={group.key ?? ""}
            className="flex flex-col gap-2"
            aria-label={grouped ? group.label : undefined}
          >
            {grouped ? <GroupLabel group={group} /> : null}
            {gallery ? (
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3 p-0">
                {files.slice(0, shown).map((file) => (
                  <GalleryCard key={file.id} file={file} rows={rows} />
                ))}
              </ul>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0">
                {files.slice(0, shown).map((file) => (
                  <ListRow key={file.id} file={file} rows={rows} />
                ))}
              </ul>
            )}
            <MoreButton
              hidden={files.length - shown}
              onMore={() => {
                more(group.key);
              }}
            />
          </section>
        );
      })}
    </div>
  );
};
