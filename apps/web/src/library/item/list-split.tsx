import { cn } from "@repo/ui/lib/cn";
import { useState } from "react";

import { ItemView } from "./item-view.tsx";
import { clampListWidth, usePref, windowLayout } from "../prefs.ts";
import { ListView } from "../library/list-view.tsx";
import type { ListViewProps } from "../library/list-view.tsx";

const KEY_STEP_PX = 16;

interface Drag {
  readonly x: number;
  readonly from: number;
  readonly width: number;
}

export const ListSplit = (list: ListViewProps) => {
  const [width, setWidth] = usePref(windowLayout, "listWidth");
  const [drag, setDrag] = useState<Drag | null>(null);
  const { openItem } = list;

  const endDrag = () => {
    if (drag !== null) {
      setWidth(drag.width);
      setDrag(null);
    }
  };

  if (openItem === null) {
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
          setDrag({ from: width, width, x: event.clientX });
        }}
        onPointerMove={(event) => {
          if (drag !== null) {
            setDrag({ ...drag, width: clampListWidth(drag.from + event.clientX - drag.x) });
          }
        }}
        onPointerUp={(event) => {
          endDrag();
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={endDrag}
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
        <ItemView itemId={openItem} />
      </div>
    </div>
  );
};
