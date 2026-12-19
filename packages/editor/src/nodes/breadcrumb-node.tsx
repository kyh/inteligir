import { PlateElement, useEditorPlugin } from "platejs/react";
import type { PlateElementProps } from "platejs/react";
import { useStore } from "zustand";

import { shownTitle } from "@repo/contract/files/file-name";
import { ChevronRight as ChevronRightIcon } from "@untitledui/icons";

import { getEditorHostIo, workspaceTitles } from "@repo/editor/host-io";
import type { Place, WorkspaceTitles } from "@repo/editor/host-io";
import { OpenFilePlugin } from "@repo/editor/open-file";

// deeper than any real folder tree, so a loop in the data can't hang the page
const PATH_MAX = 64;

const pathTo = (titles: WorkspaceTitles | null, fileId: string | null) => {
  const path: Place[] = [];
  let at = fileId === null ? undefined : titles?.places.get(fileId);

  while (at !== undefined && path.length < PATH_MAX) {
    path.unshift(at);
    at = at.parentId === null ? undefined : titles?.places.get(at.parentId);
  }

  return path;
};

/** A breadcrumb block: the folders this note sits in, from the top, each opening its own. */
export const BreadcrumbElement = (props: PlateElementProps) => {
  const { getOption } = useEditorPlugin(OpenFilePlugin);
  const fileId = getOption("fileId");
  const titles = useStore(workspaceTitles);
  const path = pathTo(titles, fileId);

  return (
    <PlateElement {...props} className="py-1">
      <nav
        contentEditable={false}
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1 text-muted-foreground select-none"
      >
        <span>Workspace</span>
        {path.map((place) => (
          <span key={place.id} className="flex items-center gap-1">
            <ChevronRightIcon aria-hidden className="size-3.5" />
            <button
              type="button"
              className="rounded-sm px-0.5 transition-colors hover:bg-muted hover:text-foreground"
              onClick={() => {
                getEditorHostIo().openFile(place.id);
              }}
            >
              {shownTitle(place.title)}
            </button>
          </span>
        ))}
      </nav>
      {props.children}
    </PlateElement>
  );
};
