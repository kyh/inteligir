import { cn } from "@repo/ui/lib/cn";
import { useState } from "react";

import { FileView } from "./file-view.tsx";
import { clampListWidth, usePref, windowLayout } from "../prefs.ts";
import { ListView } from "../workspace/list-view.tsx";
import type { ListViewProps } from "../workspace/list-view.tsx";

const KEY_STEP_PX = 16;

interface Drag {
  readonly x: number;
  readonly width: number;
}

export const ListSplit = (list: ListViewProps) => {
  const [width, setWidth] = usePref(windowLayout, "listWidth");
  const [drag, setDrag] = useState<Drag | null>(null);
  const { openFile } = list;

  const endDrag = () => {
    if (drag !== null) {
      setWidth(drag.width);
      setDrag(null);
    }
  };

  if (openFile === null) {
    return <ListView {...list} />;
  }

  return (
    <div className="flex h-full min-h-0">
      <div
        className="h-full min-h-0 shrink-0"
        style={{ width: `${String(drag?.width ?? width)}px` }}
      >
        <ListView {...list} />
      </div>
      <button
        type="button"
        aria-label="Resize the list"
        className={cn(
          "relative w-px shrink-0 cursor-col-resize bg-border outline-none",
          "before:absolute before:inset-y-0 before:-right-1.5 before:-left-1.5 before:content-['']",
          "focus-visible:bg-ring hover:bg-ring/60",
        )}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDrag({ width, x: event.clientX });
        }}
        onPointerMove={(event) => {
          if (drag !== null) {
            setDrag({ ...drag, width: clampListWidth(width + event.clientX - drag.x) });
          }
        }}
        onLostPointerCapture={endDrag}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            setWidth(
              clampListWidth(width + (event.key === "ArrowLeft" ? -KEY_STEP_PX : KEY_STEP_PX)),
            );
          }
        }}
      />
      <div className="h-full min-h-0 min-w-0 flex-1">
        <FileView fileId={openFile} />
      </div>
    </div>
  );
};
