import { PlateElement } from "platejs/react";
import type { PlateElementProps } from "platejs/react";

import { useDrawView } from "@repo/editor/view-embed";
import { stringProp } from "@repo/editor/headless/node-props";

/** A linked view: one of the workspace's views, drawn and edited in place by the app. */
export const ViewBlockElement = (props: PlateElementProps) => {
  const viewId = stringProp(props.element, "viewId") ?? "";
  const draw = useDrawView();

  return (
    <PlateElement {...props} className="py-1">
      <div contentEditable={false} className="rounded-lg border border-border">
        {draw === null ? (
          <p className="m-0 px-3 py-2 text-muted-foreground">
            This view shows in the app on the web, Mac and iPhone.
          </p>
        ) : (
          draw(viewId)
        )}
      </div>
      {props.children}
    </PlateElement>
  );
};
